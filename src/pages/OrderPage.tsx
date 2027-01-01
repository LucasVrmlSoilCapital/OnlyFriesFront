import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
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

  // The negative margin takes the yellow background behind the scalloped edge of the top bar.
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
          <Banner variant="alert" tag={t("common.closedTag")}>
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

const ManageSessionLink: React.FC<{ sessionCode: string | undefined }> = ({ sessionCode }) => {
  const { t } = useTranslation();

  return (
    <Link to={`/session/${sessionCode}/confirmation`} className={BLOCK_LINK_CLASSES}>
      {t("order.manageSession")}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
};
