import React from "react";
import { Link } from "react-router-dom";
import { Menu, OptionsModal } from "../components/menu";
import { Cart } from "../components/cart";
import { LastOrder } from "../components/cart/LastOrder";
import { Banner } from "../components/design";
import { BLOCK_LINK_CLASSES } from "../components/design/blockLinkClasses";
import { SessionLoadFailureBanner } from "../components/session/SessionLoadFailureBanner";
import { useOrderPageLogic, useFriterie } from "../hooks";
import { FriterieName } from "../components/session/FriterieName";
import { formatFriterieClosedMessage } from "../utils/friterieStatus";

export const OrderPage: React.FC<{ user: any }> = ({ user }) => {
  const {
    modalItem,
    isMainUser,
    sessionCode,
    friterieId,
    isLoading,
    menuData,
    isMenuLoading,
    menuFailure,
    hasSessionLoadFailed,
    cart,
    canOfferLastOrder,
    notAddedFromLastOrder,
    serviceFee,
    handleAddToCart,
    handleAddToCartWithOptions,
    fillCartWithLastOrder,
    closeModal,
    removeFromCart,
  } = useOrderPageLogic(user);
  const { friterieName, friterieStatus } = useFriterie(friterieId);

  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
  return (
    <div data-testid="order-page" className="-mt-6 flex-1 bg-page pt-6">
      {isMainUser && (
        <div className="px-edge pt-inside text-left">
          <ManageSessionLink sessionCode={sessionCode} />
        </div>
      )}
      {friterieName !== null && (
        <div className="px-edge pt-inside text-left font-body text-body text-ink">
          <FriterieName name={friterieName} />
        </div>
      )}
      {friterieStatus?.isOrderableToday === false && (
        <div className="px-edge pt-inside text-left lg:max-w-[calc(100%*2/3)]">
          <Banner variant="alert" tag="FERMÉ">
            {formatFriterieClosedMessage(friterieStatus.reopensAt)}
          </Banner>
        </div>
      )}
      <div className="flex w-full justify-between">
        {hasSessionLoadFailed ? (
          <div className="flex-1 px-edge pt-inside text-left">
            <SessionLoadFailureBanner />
          </div>
        ) : (
          <Menu 
            onAddToCart={handleAddToCart} 
            menuData={menuData} 
            isLoading={isMenuLoading} 
            failure={menuFailure}
          />
        )}
        <Cart
          cart={cart}
          onRemove={removeFromCart}
          user={user}
          isLoading={isLoading}
          serviceFee={serviceFee}
          lastOrderBlock={
            (canOfferLastOrder || notAddedFromLastOrder.length > 0) && (
              <LastOrder canOffer={canOfferLastOrder} notAdded={notAddedFromLastOrder} onTake={fillCartWithLastOrder} />
            )
          }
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

const ManageSessionLink: React.FC<{ sessionCode: string | undefined }> = ({ sessionCode }) => (
  <Link to={`/session/${sessionCode}/confirmation`} className={BLOCK_LINK_CLASSES}>
    Gérer la session
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  </Link>
);
