import React from "react";
import { useTranslation } from "react-i18next";
import { BOUNCE_CLASSES } from "../design/bounceClasses";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { formatPrice } from "../../utils/formatPrice";

interface CartBarProps {
  totalQuantity: number;
  totalWithServiceFee: number;
  isCartOpen: boolean;
  bouncingAddRank?: number;
  onOpen: () => void;
}

export const CartBar: React.FC<CartBarProps> = ({ totalQuantity, totalWithServiceFee, isCartOpen, bouncingAddRank, onOpen }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={isCartOpen}
      className={`fixed bottom-0 inset-x-0 z-40 flex justify-between items-center gap-tight border-t-line border-ink bg-action px-edge py-between font-display text-body text-white lg:hidden ${FOCUS_CLASSES}`}
    >
      <span>{t("order.cart.open")}</span>
      {/* The key recreates the count and the total at each add: their bounce starts again from the beginning. */}
      <span key={bouncingAddRank} data-testid="cart-bar-summary" className={`flex gap-inside ${bouncingAddRank ? BOUNCE_CLASSES : ""}`}>
        <span>{t("order.cart.itemCount", { count: totalQuantity })}</span>
        <span>{formatPrice(totalWithServiceFee)}</span>
      </span>
    </button>
  );
};
