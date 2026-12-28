import { useEffect, useState } from "react";
import { MenuItemT, SelectedOption } from "../types/menu";
import { getSession } from "../api/sessions";
import { parseSession } from "../api/parseSession";
import { Item } from "../types/session";
import { useParams } from "react-router-dom";
import { useCart, useMenu, CartItem } from "../hooks";
import { getServiceFee } from "../config/serviceFee";

export const useOrderPageLogic = (user: any) => {
  const { sessionCode } = useParams();
  const [modalItem, setModalItem] = useState<MenuItemT | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMainUser, setIsMainUser] = useState(false);
  const [isPaidByCompany, setIsPaidByCompany] = useState(false);

  const { menuData, isLoading: isMenuLoading } = useMenu();
  const { cart, setCart, addToCart, removeFromCart } = useCart();

  useEffect(() => {
    const fetchInitialData = async () => {
      if (!user || !sessionCode || !menuData) return;

      try {
        setIsLoading(true);
        const session = parseSession(await getSession(sessionCode));

        setIsMainUser(session.isMainUser);
        setIsPaidByCompany(session.is_paid_by_company);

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
      } catch (error) {
        console.error("Erreur lors de la récupération des données:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInitialData();
  }, [user, sessionCode, menuData, setCart]);

  // Le panier ne se charge qu'à partir du menu : sans menu, il n'a plus rien à attendre.
  const isMenuLoadingOrLoaded = isMenuLoading || Boolean(menuData);

  const handleAddToCart = (item: MenuItemT) => {
    // Vérifier si l'item a des options
    if (item.options && item.options.length > 0) {
      setModalItem(item);
      setIsModalOpen(true);
    } else {
      // Ajouter directement au panier si pas d'options
      addToCart(item);
    }
  };

  const handleAddToCartWithOptions = (item: MenuItemT, selectedOptions: SelectedOption[]) => {
    addToCart(item, selectedOptions);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setModalItem(null);
  };

  return {
    // State
    modalItem,
    isModalOpen,
    isLoading: isLoading && isMenuLoadingOrLoaded,
    menuData,
    isMenuLoading,
    cart,
    serviceFee: getServiceFee({ isOwner: isMainUser, isPaidByCompany }),
    
    // Actions
    handleAddToCart,
    handleAddToCartWithOptions,
    closeModal,
    removeFromCart,
  };
}; 