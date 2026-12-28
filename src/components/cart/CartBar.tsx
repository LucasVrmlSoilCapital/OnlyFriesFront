import React from "react";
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
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={isCartOpen}
      className={`fixed bottom-0 inset-x-0 z-40 flex justify-between items-center gap-tight border-t-line border-ink bg-action px-edge py-between font-display text-body text-white lg:hidden ${FOCUS_CLASSES}`}
    >
      <span>Voir le panier</span>
      {/* La clé recrée le compte et le total à chaque ajout : leur rebond repart du début. */}
      <span key={bouncingAddRank} data-testid="cart-bar-summary" className={`flex gap-inside ${bouncingAddRank ? BOUNCE_CLASSES : ""}`}>
        <span>
          {totalQuantity} article{totalQuantity > 1 ? "s" : ""}
        </span>
        <span>{formatPrice(totalWithServiceFee)}</span>
      </span>
    </button>
  );
};
