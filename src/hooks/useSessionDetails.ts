import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { closeSession, getSession, reopenSession, setSessionIsOrdered } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { MenuItemT } from "../types/menu";
import { Item, Session, SessionState, SessionUser, UserCommand } from "../types/session";
import { generateFritzyLink } from "../utils/fritzyLinkGenerator";
import { getServiceFee } from "../config/serviceFee";
import { isSessionFromBeforePayFirst } from "../config/oldSessionPayment";

export interface UserWithItems {
  user: {
    id: string;
    email: string;
    name: string | null;
  };
  items: Item[];
  hasPaid: boolean;
}

export type ParticipantStatus = "paid" | "unpaid" | "ordered" | "nothingToPay" | "noOrder";

export interface Participant {
  id: string;
  name: string;
  status: ParticipantStatus;
}

// L'étape du propriétaire dont la demande a échoué
export type FailedOwnerStep = "closing" | "reopening" | "confirmation";

interface ClosedStateChange {
  sendRequest: (sessionCode: string) => Promise<unknown>;
  isClosedOnSuccess: boolean;
  ownerStep: "closing" | "reopening";
}

const FRENCH_OWNER_STEP_NAMES: Record<ClosedStateChange["ownerStep"], string> = {
  closing: "clôture",
  reopening: "réouverture",
};

export const useSessionDetails = (
  userId: string,
  onOrderConfirmed?: () => void,
  onSessionStateChange?: (sessionState: SessionState) => void
) => {
  const { sessionCode } = useParams();
  const [usersWithItems, setUsersWithItems] = useState<UserWithItems[]>([]);
  const [allUsers, setAllUsers] = useState<SessionUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [menuData, setMenuData] = useState<MenuItemT[] | null>(null);
  const [hasLoadFailed, setHasLoadFailed] = useState<boolean>(false);
  const [isMainUser, setIsMainUser] = useState<boolean>(false);
  const [isPaidByCompany, setIsPaidByCompany] = useState<boolean>(false);
  const [isClosed, setIsClosed] = useState<boolean>(false);
  const [orderingInProgress, setOrderingInProgress] = useState<boolean>(false);
  const [orderConfirmed, setOrderConfirmed] = useState<boolean>(false);
  const [sessionData, setSessionData] = useState<Session | null>(null);
  const [isClosingOrReopening, setIsClosingOrReopening] = useState<boolean>(false);
  const [failedOwnerStep, setFailedOwnerStep] = useState<FailedOwnerStep | null>(null);

  const markAsOrdered = useCallback(async () => {
    if (!sessionCode || !userId || !isMainUser) return;
    
    try {
      setOrderingInProgress(true);
      setFailedOwnerStep(null);
      await setSessionIsOrdered(sessionCode);
      setOrderConfirmed(true);
      onOrderConfirmed?.();
    } catch (error) {
      console.error("❌ Erreur lors de la confirmation de commande:", error);
      setFailedOwnerStep("confirmation");
    } finally {
      setOrderingInProgress(false);
    }
  }, [sessionCode, userId, isMainUser, onOrderConfirmed]);

  const closeOrReopenOrders = useCallback(
    async ({ sendRequest, isClosedOnSuccess, ownerStep }: ClosedStateChange) => {
      if (!sessionCode) return;

      try {
        setIsClosingOrReopening(true);
        setFailedOwnerStep(null);
        await sendRequest(sessionCode);
        setIsClosed(isClosedOnSuccess);
      } catch (error) {
        console.error(`❌ Erreur lors de la ${FRENCH_OWNER_STEP_NAMES[ownerStep]} des commandes:`, error);
        setFailedOwnerStep(ownerStep);
      } finally {
        setIsClosingOrReopening(false);
      }
    },
    [sessionCode]
  );

  const closeOrders = () =>
    closeOrReopenOrders({ sendRequest: closeSession, isClosedOnSuccess: true, ownerStep: "closing" });

  const reopenOrders = () =>
    closeOrReopenOrders({ sendRequest: reopenSession, isClosedOnSuccess: false, ownerStep: "reopening" });

  useEffect(() => {
    const callData = async () => {
      try {
        setIsLoading(true);
        setHasLoadFailed(false);

        // Récupérer toutes les données de session en une seule fois
        const session = parseSession(await getSession(sessionCode as string));
        setSessionData(session);
        setIsMainUser(session.isMainUser);
        setIsPaidByCompany(session.is_paid_by_company);
        setIsClosed(session.is_closed);
        setOrderConfirmed(session.is_ordered);

        // Récupérer les données du menu
        const menuResponse = await fetch(
          "https://api.fritzy.be/menu/b5ce1d14-b4b4-493c-846b-eaab8a464240"
        );
        if (!menuResponse.ok) {
          throw new Error("Erreur lors du chargement du menu");
        }
        const menuJson = await menuResponse.json();
        const currentMenuData = menuJson.data;
        setMenuData(currentMenuData);

        setUsersWithItems(session.visibleCommandsWithItems.map(toUserWithItems));
        setAllUsers(session.users);

      } catch (error) {
        setHasLoadFailed(true);
        console.error("❌ Erreur lors de la récupération des données:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (sessionCode && userId) {
      callData();
    }
  }, [sessionCode, userId]);

  useEffect(() => {
    // Avant un chargement réussi, l'état de la session n'est pas connu
    if (isLoading || hasLoadFailed) return;

    onSessionStateChange?.({ isClosed, isOrdered: orderConfirmed });
  }, [isLoading, hasLoadFailed, isClosed, orderConfirmed, onSessionStateChange]);

  // Fonction pour rafraîchir les données de session
  const refreshSessionData = useCallback(async () => {
    if (!sessionCode || !userId) return;
    
    try {
      const session = parseSession(await getSession(sessionCode));
      setSessionData(session);
      setIsClosed(session.is_closed);
      setOrderConfirmed(session.is_ordered);
      setUsersWithItems(session.visibleCommandsWithItems.map(toUserWithItems));
      setAllUsers(session.users);
    } catch (error) {
      console.error("❌ Erreur lors du rafraîchissement:", error);
    }
  }, [sessionCode, userId]);

  // Polling pour les main users (pour voir les nouvelles commandes)
  useEffect(() => {
    if (!isMainUser || !sessionCode || !userId) return;
    
    const interval = setInterval(async () => {
      await refreshSessionData();
    }, 5000);
    
    return () => {
      clearInterval(interval);
    };
  }, [isMainUser, sessionCode, userId, refreshSessionData]);

  const paidUsers = allUsers.filter((user) => user.has_paid);
  const paidUserIds = new Set(paidUsers.map((user) => user.id));
  const includesUnpaidOrders = isPaidByCompany || isSessionFromBeforePayFirst(sessionData?.created_at);
  // Le propriétaire passe la commande : il n'a rien à se payer
  const ordersToPlace = usersWithItems.filter(
    ({ user }) => includesUnpaidOrders || user.id === userId || paidUserIds.has(user.id)
  );

  const grandTotal = ordersToPlace.reduce((total, userWithItems) => {
    return (
      total +
      userWithItems.items.reduce((userTotal, item) => {
        return userTotal + item.price_total;
      }, 0)
    );
  }, 0);

  const otherOrdersToPlace = ordersToPlace.filter((userWithItems) => userWithItems.user.id !== userId);
  const collectedServiceFees = otherOrdersToPlace.length * getServiceFee({ isOwner: false, isPaidByCompany });

  const fritzyLink = menuData ? generateFritzyLink(ordersToPlace, menuData) ?? undefined : undefined;

  const getParticipantStatus = ({ id, has_ordered, has_paid }: SessionUser): ParticipantStatus => {
    // Le propriétaire n'a rien à payer, ni personne quand la société paie
    const hasToPay = !isPaidByCompany && id !== userId;

    if (hasToPay && has_paid) {
      return "paid";
    }

    if (!has_ordered) {
      return "noOrder";
    }

    if (hasToPay) {
      return "unpaid";
    }

    // Quand la société paie, une personne qui a commandé a le badge « A commandé ». Sinon, il ne reste que le propriétaire
    return isPaidByCompany ? "ordered" : "nothingToPay";
  };

  const participants: Participant[] = allUsers.map((user) => ({
    id: user.id,
    name: user.name || user.email,
    status: getParticipantStatus(user),
  }));

  return {
    usersWithItems,
    allUsers,
    participants,
    isLoading,
    hasLoadFailed,
    fritzyLink,
    grandTotal,
    collectedServiceFees,
    orderCount: ordersToPlace.length,
    menuData,
    sessionCode,
    sessionData,
    isMainUser,
    isPaidByCompany,
    isClosed,
    orderingInProgress,
    isClosingOrReopening,
    orderConfirmed,
    failedOwnerStep,
    markAsOrdered,
    closeOrders,
    reopenOrders,
  };
};

const toUserWithItems = (command: UserCommand): UserWithItems => ({
  user: {
    id: command.user_id,
    email: command.user_email,
    name: command.user_name,
  },
  items: command.items,
  hasPaid: command.has_refund,
});
