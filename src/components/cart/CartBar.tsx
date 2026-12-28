import React from "react";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { formatPrice } from "../../utils/formatPrice";

interface CartBarProps {
  totalQuantity: number;
  totalWithServiceFee: number;
  isCartOpen: boolean;
  onOpen: () => void;
}

export const CartBar: React.FC<CartBarProps> = ({ totalQuantity, totalWithServiceFee, isCartOpen, onOpen }) => {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={isCartOpen}
      className={`fixed bottom-0 inset-x-0 z-40 flex justify-between items-center gap-tight border-t-line border-ink bg-action px-edge py-between font-display text-body text-white lg:hidden ${FOCUS_CLASSES}`}
    >
      <span>Voir le panier</span>
      <span className="flex gap-inside">
        <span>
          {totalQuantity} article{totalQuantity > 1 ? "s" : ""}
        </span>
        <span>{formatPrice(totalWithServiceFee)}</span>
      </span>
    </button>
  );
};
