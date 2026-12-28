import React, { useState } from "react";
import { CartBar } from "./CartBar";
import { CartItem } from "./CartItem";
import { CartPanel } from "./CartPanel";
import { CartSummary } from "./CartSummary";
import { EmptyCart } from "./EmptyCart";
import { useCart, useOrder, type CartItem as CartItemType } from "../../hooks";
import { useParams } from "react-router-dom";

interface CartProps {
  user: any;
  cart: CartItemType[];
  onRemove: (uniqueId: string) => void;
  isLoading: boolean;
  serviceFee: number;
}

export const Cart: React.FC<CartProps> = ({
  user,
  cart,
  onRemove,
  isLoading,
  serviceFee,
}) => {
  const { sessionCode } = useParams();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { calculateItemPrice } = useCart();
  const { submitOrder, isLoading: isLoadingOrder, isOrderLocked } = useOrder();

  const itemsTotal = cart.reduce(
    (sum, item) => sum + item.quantity * calculateItemPrice(item),
    0
  );
  const totalQuantity = cart.reduce((count, item) => count + item.quantity, 0);
  // Un panier vide ne coûte rien : les frais de service ne s'ajoutent qu'à une commande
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
        onOpen={() => setIsCartOpen(true)}
      />
      <CartPanel isOpen={isCartOpen} isLoading={isLoadingCart} onClose={() => setIsCartOpen(false)}>
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-primary-100 rounded-2xl flex items-center justify-center shadow-soft">
            <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
            </svg>
          </div>
          <h2 className="text-xl font-bold text-neutral-800">Mon Panier</h2>
        </div>

        {/* Cart Content */}
        {cart.length === 0 ? (
          <EmptyCart />
        ) : (
          <>
            {/* Cart Items */}
            <div className="space-y-3 flex-1">
              {cart.map((cartItem) => (
                <CartItem
                  key={cartItem.uniqueId}
                  cartItem={cartItem}
                  onRemove={onRemove}
                  calculateItemPrice={calculateItemPrice}
                />
              ))}
            </div>

            <CartSummary
              totalWithServiceFee={totalWithServiceFee}
              serviceFee={serviceFee}
              onOrder={handleOrder}
              isLoadingOrder={isLoadingOrder}
            />

            {isOrderLocked && (
              <p role="alert" className="mt-3 text-center text-sm text-error-700">
                Votre commande est déjà payée, elle n'est plus modifiable. Pour un changement, contactez
                l'administrateur de la session.
              </p>
            )}
          </>
        )}
      </CartPanel>
    </>
  );
};
