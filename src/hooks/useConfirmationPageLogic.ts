import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { Item, Session } from "../types/session";
import { setRefund } from "../api/orders";
import { getServiceFee } from "../config/serviceFee";

export const useConfirmationPageLogic = (userId: any) => {
  const [isMainUser, setIsMainUser] = useState<boolean>(false);
  const [iban, setIban] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [serviceFee, setServiceFee] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOrdered, setIsOrdered] = useState<boolean>(false);
  const [initialLoadDone, setInitialLoadDone] = useState<boolean>(false);
  const [userItems, setUserItems] = useState<Item[]>([]);
  const [userTotal, setUserTotal] = useState<number>(0);
  const [hasRefunded, setHasRefunded] = useState<boolean>(false);
  const [isSubmittingRefund, setIsSubmittingRefund] = useState<boolean>(false);
  const [sessionData, setSessionData] = useState<Session | null>(null);

  const { sessionCode } = useParams();

  const markAsRefunded = useCallback(async () => {
    if (!sessionCode || !userId?.userId || isSubmittingRefund) return;

    if (!window.confirm("Après ce clic, votre commande n'est plus modifiable.")) return;
    
    try {
      setIsSubmittingRefund(true);
      await setRefund(sessionCode);
      setHasRefunded(true);
    } catch (error) {
      console.error("❌ Erreur lors du marquage du remboursement:", error);
    } finally {
      setIsSubmittingRefund(false);
    }
  }, [sessionCode, userId?.userId, isSubmittingRefund]);

  useEffect(() => {
    const loadSessionData = async () => {
      try {
        setIsLoading(true);
        
        // Récupérer toutes les données de session en une seule fois
        const session = parseSession(await getSession(sessionCode as string));
        setSessionData(session);
        setIsMainUser(session.isMainUser);
        
        // Récupérer les informations du propriétaire
        setIban(session.owner_iban);
        setEmail(session.owner_email);
        
        // Récupérer le statut de commande
        setIsOrdered(session.is_ordered);
        
        // Récupérer les items de l'utilisateur et son statut de remboursement
        if (session.user_command) {
          const items = session.user_command.items;
          setUserItems(items);
          setHasRefunded(session.user_command.has_refund);
          
          // Calculer le total à partir des items
          const total = items.reduce((sum: number, item: Item) => sum + item.price_total, 0);
          const fee =
            items.length === 0
              ? 0
              : getServiceFee({ isOwner: session.isMainUser, isPaidByCompany: session.is_paid_by_company });
          setUserTotal(total);
          setServiceFee(fee);
          setAmount(total + fee);
        } else {
          setUserItems([]);
          setUserTotal(0);
          setServiceFee(0);
          setAmount(0);
          setHasRefunded(false);
        }

        setInitialLoadDone(true);
      } catch (error) {
        console.error("❌ Erreur lors du chargement des données:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (sessionCode && userId?.userId) {
      loadSessionData();
    }
  }, [userId?.userId, sessionCode]);

  // Fonction pour vérifier le statut de commande (pour non-main-users)
  const checkOrderStatus = useCallback(async () => {
    if (!sessionCode || !userId?.userId) return false;
    
    try {
      const session = parseSession(await getSession(sessionCode));
      const ordered = session.is_ordered || false;
      setIsOrdered(ordered);
      return ordered;
    } catch (error) {
      console.error("❌ Erreur lors de la vérification du statut de commande:", error);
      return false;
    }
  }, [sessionCode, userId?.userId]);

  // Polling pour les non-main-users quand la commande n'est pas encore passée
  useEffect(() => {
    // Condition pour démarrer le polling pour non-main-users seulement (s'arrête quand ordered)
    const shouldStartPollingForUser = initialLoadDone && !isMainUser && !isOrdered && sessionCode && userId?.userId && !isLoading;

    if (shouldStartPollingForUser) {
      const interval = setInterval(async () => {
        const ordered = await checkOrderStatus();
        if (ordered) {
          // Le polling s'arrêtera automatiquement car isOrdered va changer
        }
      }, 5000); // 5 secondes
      
      return () => {
        clearInterval(interval);
      };
    }
  }, [initialLoadDone, isMainUser, isOrdered, sessionCode, userId?.userId, isLoading, checkOrderStatus]);

  return {
    isMainUser,
    iban,
    email,
    amount,
    serviceFee,
    isLoading,
    sessionCode,
    isOrdered,
    initialLoadDone,
    userItems,
    userTotal,
    hasRefunded,
    isSubmittingRefund,
    markAsRefunded,
    sessionData,
  };
}; 