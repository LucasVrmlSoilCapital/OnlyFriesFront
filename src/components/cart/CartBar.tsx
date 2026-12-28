import React from 'react';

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
      className="fixed bottom-0 inset-x-0 z-40 flex justify-between items-center px-4 py-4 bg-primary-500 text-white font-bold shadow-strong lg:hidden"
    >
      <span>Voir le panier</span>
      <span className="flex gap-3">
        <span>
          {totalQuantity} article{totalQuantity > 1 ? "s" : ""}
        </span>
        <span>{totalWithServiceFee.toFixed(2)}€</span>
      </span>
    </button>
  );
};
