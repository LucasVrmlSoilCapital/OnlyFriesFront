import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { CartBar } from "./CartBar";
import { CartPanel } from "./CartPanel";
import { Button, Receipt } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useAddBounce, useCart, useOrder, type CartItem } from "../../hooks";

interface CartProps {
  user: any;
  cart: CartItem[];
  onRemove: (uniqueId: string) => void;
  isLoading: boolean;
  serviceFee: number;
  /** Au-dessus des lignes d'un panier rempli, sous le texte d'un panier vide */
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
  const { sessionCode } = useParams();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { calculateItemPrice } = useCart();
  const { submitOrder, isLoading: isLoadingOrder, isOrderLocked } = useOrder();

  const { bouncingAddRank, isLineBouncing } = useAddBounce(cart);

  const receiptLines = cart.map((cartItem) => ({
    id: cartItem.uniqueId,
    quantity: cartItem.quantity,
    name: cartItem.item.name?.["fr"] || "",
    options: joinChoiceNames(cartItem),
    linePrice: cartItem.quantity * calculateItemPrice(cartItem),
    isBouncing: isLineBouncing(cartItem),
  }));
  const itemsTotal = receiptLines.reduce((sum, line) => sum + line.linePrice, 0);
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
        bouncingAddRank={bouncingAddRank}
        onOpen={() => setIsCartOpen(true)}
      />
      <CartPanel isOpen={isCartOpen} isLoading={isLoadingCart} onClose={() => setIsCartOpen(false)}>
        {cart.length > 0 && lastOrderBlock && <div className="mb-between">{lastOrderBlock}</div>}
        <Receipt
          title="Mon panier"
          lines={receiptLines}
          serviceFee={serviceFee}
          total={totalWithServiceFee}
          onRemoveLine={onRemove}
          emptyContent={lastOrderBlock}
        />

        {cart.length > 0 && (
          <div className="mt-between grid gap-inside">
            <Button onClick={handleOrder} busy={isLoadingOrder}>
              {isLoadingOrder ? "Validation en cours..." : "Valider ma commande"}
            </Button>
            <p className="text-center text-note">
              Tant que vous n'avez pas payé, une nouvelle commande remplace la précédente.
            </p>
            {isOrderLocked && (
              <p role="alert" className={`p-inside text-center ${BLOCK_CLASSES}`}>
                Votre commande est déjà payée, elle n'est plus modifiable. Pour un changement, contactez
                l'administrateur de la session.
              </p>
            )}
          </div>
        )}
      </CartPanel>
    </>
  );
};

const joinChoiceNames = ({ selectedOptions = [] }: CartItem): string => {
  const choices = selectedOptions.flatMap((option) => option.choices);

  return choices.map((choice) => choice.choiceName).join(", ");
};
