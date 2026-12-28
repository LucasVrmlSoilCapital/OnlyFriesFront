import React from "react";
import { Menu, MenuItemModal } from "../components/menu";
import { Cart } from "../components/cart";
import { FriterieClosedBanner } from "../components/ui";
import { useOrderPageLogic, useFriterieStatus } from "../hooks";

export const OrderPage: React.FC<{ user: any }> = ({ user }) => {
  const {
    modalItem,
    isModalOpen,
    isLoading,
    menuData,
    isMenuLoading,
    cart,
    serviceFee,
    handleAddToCart,
    handleAddToCartWithOptions,
    closeModal,
    removeFromCart,
  } = useOrderPageLogic(user);
  const friterieStatus = useFriterieStatus();
  const isFriterieClosed = friterieStatus !== null && !friterieStatus.isOrderableToday;

  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
  return (
    <div data-testid="order-page" className="-mt-6 flex-1 bg-page pt-6">
      {isFriterieClosed && (
        <div className="px-edge pt-inside text-left lg:max-w-[calc(100%*2/3)]">
          <FriterieClosedBanner friterieStatus={friterieStatus} />
        </div>
      )}
      <div className="flex w-full justify-between">
        <Menu 
          onAddToCart={handleAddToCart} 
          menuData={menuData} 
          isLoading={isMenuLoading} 
        />
        <Cart
          cart={cart}
          onRemove={removeFromCart}
          user={user}
          isLoading={isLoading}
          serviceFee={serviceFee}
        />
      
        {modalItem && (
          <MenuItemModal
            item={modalItem}
            isOpen={isModalOpen}
            onClose={closeModal}
            onAddToCart={handleAddToCartWithOptions}
          />
        )}
      </div>
    </div>
  );
}; 