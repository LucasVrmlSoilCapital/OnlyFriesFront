import { useEffect, useState } from "react";
import { getLastOrder } from "../api/orders";
import { PastItem } from "../types/session";
import { MenuItemT } from "../types/menu";
import { LineToAdd, matchPastOrder, NotAdded } from "../utils/matchPastOrder";

interface LastOrderResult {
  items: PastItem[];
  notAdded: NotAdded[];
  /** Returns the lines to put in the cart, and keeps in `notAdded` what today's menu does not let the person take again. */
  applyLastOrderToMenu: (menu: MenuItemT[]) => LineToAdd[];
}

/** The person's last order at the friterie of the session, read only when `canStillFillCart`. */
export const useLastOrder = (sessionCode: string | undefined, canStillFillCart: boolean): LastOrderResult => {
  const [items, setItems] = useState<PastItem[]>([]);
  const [notAdded, setNotAdded] = useState<NotAdded[]>([]);

  useEffect(() => {
    if (!sessionCode || !canStillFillCart) return;

    const fetchLastOrder = async () => {
      try {
        setItems(await getLastOrder(sessionCode));
      } catch (error) {
        // With no answer, the page stays as before: no button, no message
        console.error("Erreur lors de la lecture de la dernière commande:", error);
      }
    };

    fetchLastOrder();
  }, [sessionCode, canStillFillCart]);

  const applyLastOrderToMenu = (menu: MenuItemT[]): LineToAdd[] => {
    const match = matchPastOrder(items, menu);
    setNotAdded(match.notAdded);

    return match.linesToAdd;
  };

  return { items, notAdded, applyLastOrderToMenu };
};
