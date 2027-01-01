import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { i18n } from '../i18n';
import { CartItem } from './useCart';
import { SelectedOption } from '../types/menu';
import { findMenuGroup, getChosenChoiceName, getMenuName, toSavedName } from '../utils/menuName';
import { setItems } from '../api/orders';
import { PaidOrderLockedError } from '../api/paidOrderLockedError';
import { SessionClosedError } from '../api/sessionClosedError';

export const useOrder = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isOrderLocked, setIsOrderLocked] = useState(false);
  const navigate = useNavigate();

  const submitOrder = useCallback(async (
    sessionCode: string, 
    user: any, 
    cart: CartItem[]
  ) => {
    try {
      setIsLoading(true);

      const items = cart.map(toOrderItem);

      await setItems(sessionCode, items);
      navigate(`/session/${sessionCode}/confirmation`);
    } catch (err) {
      // The payment page itself sends a person without a cart to "too late"
      if (err instanceof SessionClosedError) {
        navigate(`/session/${sessionCode}/confirmation`, { replace: true });
        return;
      }

      setIsOrderLocked(err instanceof PaidOrderLockedError);
      console.error('Error while submitting the order:', err);
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  return {
    submitOrder,
    isLoading,
    isOrderLocked
  };
};

const toOrderItem = (cartItem: CartItem) => ({
  uuid_fritzy: cartItem.item.id,
  name: getMenuName(cartItem.item.name),
  price: cartItem.item.price?.regular || 0,
  number: cartItem.quantity,
  comment: "",
  extras: toOrderExtras(cartItem),
});

const toOrderExtras = ({ item, selectedOptions = [] }: CartItem) =>
  selectedOptions.flatMap((selectedOption) => toGroupExtras(item, selectedOption));

const toGroupExtras = (item: CartItem["item"], { optionId, optionName, choices }: SelectedOption) => {
  const menuGroup = findMenuGroup(item.options, optionId);
  const groupName = getMenuName(menuGroup?.name ?? { fr: optionName }) || i18n.t("order.options.unnamedOption");

  return choices.map(({ choiceId, choiceName, price }) => {
    const chosenChoice = { groupId: optionId, choiceId, frenchName: choiceName };
    const shownChoiceName = getChosenChoiceName(item.options, chosenChoice);

    return {
      group_uuid: optionId,
      group_name: toSavedName(groupName),
      option_uuid: optionId,
      selection_id: choiceId,
      choice_name: toSavedName(shownChoiceName),
      qty: 1,
      price_unit: price,
    };
  });
};
