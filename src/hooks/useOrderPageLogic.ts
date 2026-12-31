import { useEffect, useState } from "react";
import { MenuItemT, SelectedOption } from "../types/menu";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { Item, Session } from "../types/session";
import { useParams } from "react-router-dom";
import { useCart, useMenu, CartItem } from "../hooks";
import { getServiceFee } from "../config/serviceFee";
import { useLastOrder } from "./useLastOrder";

export const useOrderPageLogic = (user: any) => {
  const { sessionCode } = useParams();
  const [modalItem, setModalItem] = useState<MenuItemT | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [hasSessionLoadFailed, setHasSessionLoadFailed] = useState(false);

  const { menuData, isLoading: isMenuLoading, failure: menuFailure } = useMenu(session?.friterieId);
  const { cart, setCart, addToCart, removeFromCart } = useCart();
  // Une commande payée ne change plus : rien à reprendre pour elle
  const canStillFillCart = session !== null && !session.user_command?.has_refund;
  const lastOrder = useLastOrder(sessionCode, canStillFillCart);
  const isMainUser = session?.isMainUser ?? false;

  // La session se charge sans attendre le menu : le propriétaire la gère même quand Fritzy ne répond pas.
  useEffect(() => {
    const fetchSession = async () => {
      if (!user || !sessionCode) return;

      try {
        setIsLoading(true);
        setHasSessionLoadFailed(false);
        setSession(parseSession(await getSession(sessionCode)));
      } catch (error) {
        console.error("Erreur lors de la récupération de la session:", error);
        setHasSessionLoadFailed(true);
        setIsLoading(false);
      }
    };

    fetchSession();
  }, [user, sessionCode]);

  useEffect(() => {
    if (!session || !menuData) return;

    // Récupérer les items de l'utilisateur actuel depuis user_command
    const items: Item[] = session.user_command?.items ?? [];

    if (items.length > 0) {
      const cartItems: CartItem[] = [];
      
      items.forEach((item) => {
        const menuItem = menuData.find(
          (m: MenuItemT) => m.id === item.uuid_fritzy
        );
        
        if (menuItem) {
          // Reconstituer les selectedOptions à partir des extras
          const selectedOptionsMap = new Map<string, SelectedOption>();
          
          item.extras.forEach(extra => {
            const optionId = extra.group_uuid;
            const optionName = extra.group_name.fr || extra.group_name.en || '';
            
            if (!selectedOptionsMap.has(optionId)) {
              selectedOptionsMap.set(optionId, {
                optionId,
                optionName,
                choices: []
              });
            }
            
            selectedOptionsMap.get(optionId)!.choices.push({
              choiceId: extra.selection_id,
              choiceName: extra.choice_name.fr || extra.choice_name.en || '',
              price: extra.price_unit
            });
          });

          const selectedOptions = Array.from(selectedOptionsMap.values());

          cartItems.push({
            quantity: item.number,
            item: menuItem,
            uniqueId: `${item.uuid_fritzy}-${item.id}-${Date.now()}`,
            selectedOptions: selectedOptions,
          });
        }
      });

      setCart(cartItems);
    }

    setIsLoading(false);
  }, [session, menuData, setCart]);

  // Quand la session n'a pas pu être chargée, la friterie reste inconnue : aucun menu à attendre.
  const isWaitingForMenu = isMenuLoading && !hasSessionLoadFailed;
  // Le panier ne se charge qu'à partir du menu : sans menu, il n'a plus rien à attendre.
  const isMenuLoadingOrLoaded = isWaitingForMenu || Boolean(menuData);

  const handleAddToCart = (item: MenuItemT) => {
    // Vérifier si l'item a des options
    if (item.options && item.options.length > 0) {
      setModalItem(item);
    } else {
      // Ajouter directement au panier si pas d'options
      addToCart(item);
    }
  };

  const handleAddToCartWithOptions = (item: MenuItemT, selectedOptions: SelectedOption[]) => {
    addToCart(item, selectedOptions);
  };

  const canOfferLastOrder = !isLoading && cart.length === 0 && menuData !== null && lastOrder.items.length > 0;

  const fillCartWithLastOrder = () => {
    if (!menuData) return;

    const linesToAdd = lastOrder.applyLastOrderToMenu(menuData);
    linesToAdd.forEach(({ item, selectedOptions, quantity }) => addToCart(item, selectedOptions, quantity));
  };

  const closeModal = () => {
    setModalItem(null);
  };

  return {
    // State
    modalItem,
    isMainUser,
    sessionCode,
    friterieId: session?.friterieId,
    isLoading: isLoading && isMenuLoadingOrLoaded,
    menuData,
    isMenuLoading: isWaitingForMenu,
    menuFailure,
    hasSessionLoadFailed,
    cart,
    canOfferLastOrder,
    notAddedFromLastOrder: lastOrder.notAdded,
    serviceFee: getServiceFee({ isOwner: isMainUser, isPaidByCompany: session?.is_paid_by_company ?? false }),
    
    // Actions
    handleAddToCart,
    handleAddToCartWithOptions,
    fillCartWithLastOrder,
    closeModal,
    removeFromCart,
  };
}; 