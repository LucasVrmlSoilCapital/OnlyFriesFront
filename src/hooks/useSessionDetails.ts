import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { closeSession, getSession, reopenSession, setSessionIsOrdered } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { Item, Session, SessionState, SessionUser, UserCommand } from "../types/session";
import { generateFritzyLink } from "../utils/fritzyLinkGenerator";
import { getServiceFee } from "../config/serviceFee";
import { isSessionFromBeforePayFirst } from "../config/oldSessionPayment";
import { useMenu } from "./useMenu";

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
  accessoryIds: string[];
  status: ParticipantStatus;
}

export type FailedOwnerStep = "closing" | "reopening" | "confirmation";

interface ClosedStateChange {
  sendRequest: (sessionCode: string) => Promise<unknown>;
  isClosedOnSuccess: boolean;
  ownerStep: "closing" | "reopening";
}

export const useSessionDetails = (
  userId: string,
  onOrderConfirmed?: () => void,
  onSessionStateChange?: (sessionState: SessionState) => void
) => {
  const { sessionCode } = useParams();
  const [usersWithItems, setUsersWithItems] = useState<UserWithItems[]>([]);
  const [allUsers, setAllUsers] = useState<SessionUser[]>([]);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [hasLoadFailed, setHasLoadFailed] = useState<boolean>(false);
  const [isMainUser, setIsMainUser] = useState<boolean>(false);
  const [isPaidByCompany, setIsPaidByCompany] = useState<boolean>(false);
  const [isClosed, setIsClosed] = useState<boolean>(false);
  const [orderingInProgress, setOrderingInProgress] = useState<boolean>(false);
  const [orderConfirmed, setOrderConfirmed] = useState<boolean>(false);
  const [sessionData, setSessionData] = useState<Session | null>(null);
  const { menuData, isLoading: isMenuLoading, failure: menuFailure } = useMenu(sessionData?.friterieId);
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
      console.error("Error while confirming the order:", error);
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
        console.error(`Error while ${ownerStep} the orders:`, error);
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
        setIsSessionLoading(true);
        setHasLoadFailed(false);

        const session = parseSession(await getSession(sessionCode as string));
        setSessionData(session);
        setIsMainUser(session.isMainUser);
        setIsPaidByCompany(session.is_paid_by_company);
        setIsClosed(session.is_closed);
        setOrderConfirmed(session.is_ordered);

        setUsersWithItems(session.visibleCommandsWithItems.map(toUserWithItems));
        setAllUsers(session.users);

      } catch (error) {
        setHasLoadFailed(true);
        console.error("Error while fetching the data:", error);
      } finally {
        setIsSessionLoading(false);
      }
    };

    if (sessionCode && userId) {
      callData();
    }
  }, [sessionCode, userId]);

  useEffect(() => {
    // Before a successful load, the state of the session is unknown
    if (isSessionLoading || hasLoadFailed) return;

    onSessionStateChange?.({ isClosed, isOrdered: orderConfirmed });
  }, [isSessionLoading, hasLoadFailed, isClosed, orderConfirmed, onSessionStateChange]);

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
      console.error("Error while refreshing:", error);
    }
  }, [sessionCode, userId]);

  // The owner polls to see the new orders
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
  // The owner places the order, so they owe themselves nothing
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

  const fritzyLink =
    sessionData && menuData
      ? generateFritzyLink(ordersToPlace, menuData, sessionData.friterieId) ?? undefined
      : undefined;

  const getParticipantStatus = ({ id, has_ordered, has_paid }: SessionUser): ParticipantStatus => {
    // The owner has nothing to pay, and nobody does when the company pays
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

    // When the company pays, a person who ordered gets the "Ordered" badge. Otherwise, only the owner is left
    return isPaidByCompany ? "ordered" : "nothingToPay";
  };

  const participants: Participant[] = allUsers.map((user) => ({
    id: user.id,
    name: user.name || user.email,
    accessoryIds: user.accessoryIds,
    status: getParticipantStatus(user),
  }));

  return {
    usersWithItems,
    allUsers,
    participants,
    // When the session could not be loaded, the friterie stays unknown: no menu to wait for
    isLoading: isSessionLoading || (!hasLoadFailed && isMenuLoading),
    hasLoadFailed,
    fritzyLink,
    menuFailure,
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
