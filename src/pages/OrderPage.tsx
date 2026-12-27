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

  return (
    <div className="pt-20">
      {isFriterieClosed && (
        <div className="lg:max-w-[calc(100%*2/3)] px-4 pt-4 bg-cream-300">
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