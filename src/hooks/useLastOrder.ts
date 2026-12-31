import { useEffect, useState } from "react";
import { getLastOrder } from "../api/orders";
import { PastItem } from "../types/session";
import { MenuItemT } from "../types/menu";
import { LineToAdd, matchPastOrder } from "../utils/matchPastOrder";

interface LastOrderResult {
  items: PastItem[];
  notAdded: string[];
  /** Rend les lignes à mettre au panier et retient ce que le menu du jour ne permet pas de reprendre. */
  applyLastOrderToMenu: (menu: MenuItemT[]) => LineToAdd[];
}

/** La dernière commande de la personne à la friterie de la session, lue seulement si `canStillFillCart`. */
export const useLastOrder = (sessionCode: string | undefined, canStillFillCart: boolean): LastOrderResult => {
  const [items, setItems] = useState<PastItem[]>([]);
  const [notAdded, setNotAdded] = useState<string[]>([]);

  useEffect(() => {
    if (!sessionCode || !canStillFillCart) return;

    const fetchLastOrder = async () => {
      try {
        setItems(await getLastOrder(sessionCode));
      } catch (error) {
        // Sans réponse, la page reste celle d'avant : pas de bouton, pas de message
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
