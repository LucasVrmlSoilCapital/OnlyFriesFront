import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CartBar } from "./CartBar";
import { CartPanel } from "./CartPanel";
import { Button, Receipt } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useAddBounce, useCart, useOrder, type CartItem } from "../../hooks";
import { getChosenChoiceName, getMenuName } from "../../utils/menuName";

interface CartProps {
  user: any;
  cart: CartItem[];
  onRemove: (uniqueId: string) => void;
  isLoading: boolean;
  serviceFee: number;
  /** Above the lines of a filled cart, under the text of an empty one */
  lastOrderBlock?: React.ReactNode;
}

export const Cart: React.FC<CartProps> = ({
  user,
  cart,
  onRemove,
  isLoading,
  serviceFee,
  lastOrderBlock,
}) => {
  const { t } = useTranslation();
  const { sessionCode } = useParams();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { calculateItemPrice } = useCart();
  const { submitOrder, isLoading: isLoadingOrder, isOrderLocked } = useOrder();

  const { bouncingAddRank, isLineBouncing } = useAddBounce(cart);

  const receiptLines = cart.map((cartItem) => ({
    id: cartItem.uniqueId,
    quantity: cartItem.quantity,
    name: getMenuName(cartItem.item.name),
    options: joinChoiceNames(cartItem),
    linePrice: cartItem.quantity * calculateItemPrice(cartItem),
    isBouncing: isLineBouncing(cartItem),
  }));
  const itemsTotal = receiptLines.reduce((sum, line) => sum + line.linePrice, 0);
  const totalQuantity = cart.reduce((count, item) => count + item.quantity, 0);
  // An empty cart costs nothing: the service fee only adds to an order
  const totalWithServiceFee = cart.length === 0 ? 0 : itemsTotal + serviceFee;

  const handleOrder = async () => {
    if (sessionCode && user) {
      await submitOrder(sessionCode, user, cart);
    }
  };

  const isLoadingCart = isLoading && cart.length === 0;

  return (
    <>
      <CartBar
        totalQuantity={totalQuantity}
        totalWithServiceFee={totalWithServiceFee}
        isCartOpen={isCartOpen}
        bouncingAddRank={bouncingAddRank}
        onOpen={() => setIsCartOpen(true)}
      />
      <CartPanel isOpen={isCartOpen} isLoading={isLoadingCart} onClose={() => setIsCartOpen(false)}>
        {cart.length > 0 && lastOrderBlock && <div className="mb-between">{lastOrderBlock}</div>}
        <Receipt
          title={t("order.cart.title")}
          lines={receiptLines}
          serviceFee={serviceFee}
          total={totalWithServiceFee}
          onRemoveLine={onRemove}
          emptyContent={lastOrderBlock}
        />

        {cart.length > 0 && (
          <div className="mt-between grid gap-inside">
            <Button onClick={handleOrder} busy={isLoadingOrder}>
              {isLoadingOrder ? t("order.cart.submitting") : t("order.cart.submit")}
            </Button>
            <p className="text-center text-note">{t("order.cart.replacedUntilPaid")}</p>
            {isOrderLocked && (
              <p role="alert" className={`p-inside text-center ${BLOCK_CLASSES}`}>
                {t("order.cart.paidOrderLocked")}
              </p>
            )}
          </div>
        )}
      </CartPanel>
    </>
  );
};

const joinChoiceNames = ({ item, selectedOptions = [] }: CartItem): string => {
  const names = selectedOptions.flatMap(({ optionId, choices }) =>
    choices.map(({ choiceId, choiceName }) =>
      getChosenChoiceName(item.options, { groupId: optionId, choiceId, frenchName: choiceName })
    )
  );

  return names.join(", ");
};
