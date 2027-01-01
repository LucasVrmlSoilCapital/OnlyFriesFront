import { useEffect, useState } from "react";
import { MenuItemT, SelectedOption } from "../types/menu";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { Item, Session } from "../types/session";
import { useParams } from "react-router-dom";
import { useCart, useMenu, CartItem } from "../hooks";
import { getServiceFee } from "../config/serviceFee";
import { useLastOrder } from "./useLastOrder";
import { findMenuChoice, findMenuGroup, getFrenchName } from "../utils/menuName";

export const useOrderPageLogic = (user: any) => {
  const { sessionCode } = useParams();
  const [modalItem, setModalItem] = useState<MenuItemT | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [hasSessionLoadFailed, setHasSessionLoadFailed] = useState(false);

  const { menuData, isLoading: isMenuLoading, failure: menuFailure } = useMenu(session?.friterieId);
  const { cart, setCart, addToCart, removeFromCart } = useCart();
  // A paid order no longer changes, so the person cannot take their last order again
  const canStillFillCart = session !== null && !session.user_command?.has_refund;
  const lastOrder = useLastOrder(sessionCode, canStillFillCart);
  const isMainUser = session?.isMainUser ?? false;

  // The session loads without waiting for the menu: the owner manages it even when Fritzy does not answer.
  useEffect(() => {
    const fetchSession = async () => {
      if (!user || !sessionCode) return;

      try {
        setIsLoading(true);
        setHasSessionLoadFailed(false);
        setSession(parseSession(await getSession(sessionCode)));
      } catch (error) {
        console.error("Error while fetching the session:", error);
        setHasSessionLoadFailed(true);
        setIsLoading(false);
      }
    };

    fetchSession();
  }, [user, sessionCode]);

  useEffect(() => {
    if (!session || !menuData) return;

    const items: Item[] = session.user_command?.items ?? [];

    if (items.length > 0) {
      const cartItems: CartItem[] = [];
      
      items.forEach((item) => {
        const menuItem = menuData.find(
          (m: MenuItemT) => m.id === item.uuid_fritzy
        );
        
        if (menuItem) {
          const selectedOptionsMap = new Map<string, SelectedOption>();
          
          item.extras.forEach(extra => {
            const optionId = extra.group_uuid;
            const menuGroup = findMenuGroup(menuItem.options, optionId);
            const menuChoice = findMenuChoice(menuGroup, extra.selection_id);
            const optionName = getFrenchName(extra.group_name, menuGroup?.name);
            
            if (!selectedOptionsMap.has(optionId)) {
              selectedOptionsMap.set(optionId, {
                optionId,
                optionName,
                choices: []
              });
            }
            
            selectedOptionsMap.get(optionId)!.choices.push({
              choiceId: extra.selection_id,
              choiceName: getFrenchName(extra.choice_name, menuChoice?.name),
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

  // When the session could not be loaded, the friterie stays unknown: no menu to wait for.
  const isWaitingForMenu = isMenuLoading && !hasSessionLoadFailed;
  // The cart only loads from the menu: without a menu, it has nothing left to wait for.
  const isMenuLoadingOrLoaded = isWaitingForMenu || Boolean(menuData);

  const handleAddToCart = (item: MenuItemT) => {
    if (item.options && item.options.length > 0) {
      setModalItem(item);
    } else {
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