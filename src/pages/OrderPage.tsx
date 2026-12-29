import React from "react";
import { Menu, OptionsModal } from "../components/menu";
import { Cart } from "../components/cart";
import { Banner } from "../components/design";
import { useOrderPageLogic, useFriterieStatus } from "../hooks";
import { formatFriterieClosedMessage } from "../utils/friterieStatus";

export const OrderPage: React.FC<{ user: any }> = ({ user }) => {
  const {
    modalItem,
    isLoading,
    menuData,
    isMenuLoading,
    menuFailure,
    cart,
    serviceFee,
    handleAddToCart,
    handleAddToCartWithOptions,
    closeModal,
    removeFromCart,
  } = useOrderPageLogic(user);
  const { friterieStatus } = useFriterieStatus();

  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
  return (
    <div data-testid="order-page" className="-mt-6 flex-1 bg-page pt-6">
      {friterieStatus?.isOrderableToday === false && (
        <div className="px-edge pt-inside text-left lg:max-w-[calc(100%*2/3)]">
          <Banner variant="alert" tag="FERMÉ">
            {formatFriterieClosedMessage(friterieStatus.reopensAt)}
          </Banner>
        </div>
      )}
      <div className="flex w-full justify-between">
        <Menu 
          onAddToCart={handleAddToCart} 
          menuData={menuData} 
          isLoading={isMenuLoading} 
          failure={menuFailure}
        />
        <Cart
          cart={cart}
          onRemove={removeFromCart}
          user={user}
          isLoading={isLoading}
          serviceFee={serviceFee}
        />
      
        {modalItem && (
          <OptionsModal
            item={modalItem}
            onClose={closeModal}
            onAddToCart={handleAddToCartWithOptions}
          />
        )}
      </div>
    </div>
  );
}; 