import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { i18n } from "../i18n";
import { SessionDetailsPage } from "./SessionDetailsPage";
import { OrderReceipt, PaymentRequest } from "../components/payment";
import { ConfirmedOrderRain } from "../components/session/ConfirmedOrderRain";
import { GameLauncher } from "../components/game";
import { FriesLoader, LoadingSpinner } from "../components/design";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import { BLOCK_LINK_CLASSES } from "../components/design/blockLinkClasses";
import { useConfirmationPageLogic } from "../hooks";
import { useAuth } from "../contexts/AuthContext";
import { isSessionFromBeforePayFirst } from "../config/oldSessionPayment";
import { formatPrice } from "../utils/formatPrice";

// The column at the top of the page, and the wider session section under it, on the owner's page.
const TOP_COLUMN_CLASSES = "mx-auto w-full max-w-xl px-edge";
const SESSION_SECTION_CLASSES = "mx-auto w-full max-w-6xl px-edge";

// The negative margin takes the yellow background behind the scalloped edge of the top bar.
const YELLOW_AREA_CLASSES = "-mt-6 bg-page pt-6 font-body text-body text-ink";

export const ConfirmationPage = (userId: any) => {
  const { t } = useTranslation();
  const {
    isMainUser,
    iban,
    email,
    amount,
    serviceFee,
    isLoading,
    sessionCode,
    isClosed,
    isOrdered,
    initialLoadDone,
    isTooLateWithoutCart,
    userItems,
    userTotal,
    hasPaid,
    hasJustPaid,
    isMarkingAsPaid,
    markAsPaid,
    hasMarkingAsPaidFailed,
    sessionData,
    applySessionState,
  } = useConfirmationPageLogic(userId);

  const { user } = useAuth();
  // False when the page opens on an order already placed: the mascot does not bounce.
  const [hasJustConfirmedOrder, setHasJustConfirmedOrder] = useState(false);

  if (isLoading || isTooLateWithoutCart) {
    return (
      <div
        data-testid="confirmation-loading-screen"
        className={`flex flex-1 items-center justify-center px-edge pb-section ${YELLOW_AREA_CLASSES}`}
      >
        <FriesLoader />
      </div>
    );
  }

  // A participant still waiting for the group order: the page checks the session.
  const isPolling = initialLoadDone && !isMainUser && !isOrdered;

  // The account email stands in for a person with no name.
  const userName: string | undefined = sessionData?.user_command?.user_name || user?.email;
  const shownUserName = userName || t("payment.unnamedPerson");

  // A session created before the field "beneficiary name" has no such name: the owner's email stands in.
  const beneficiaryName = sessionData?.beneficiary_name || email;

  const isPayingParticipant = !isMainUser && !sessionData?.is_paid_by_company;
  const ownerName = sessionData?.owner_name || email;
  // For the page, an ordered session is no longer "closed": the order is placed.
  const isParticipantInClosedSession = !isMainUser && isClosed && !isOrdered;
  // The Fritzy link leaves out unpaid orders, except the owner's and those of a session the company pays for.
  const isOrderLeftOut =
    isPayingParticipant &&
    isOrdered &&
    userItems.length > 0 &&
    !hasPaid &&
    !isSessionFromBeforePayFirst(sessionData?.created_at);
  const isUnpaidParticipantInClosedSession = isParticipantInClosedSession && isPayingParticipant && !hasPaid;

  const mustPayToBeIncluded = isPayingParticipant && !isClosed && !isOrdered && userTotal > 0 && !hasPaid;
  const isPaidOrderAwaitingGroupOrder = isPayingParticipant && !isOrdered && hasPaid;

  const isOwnerOfPlacedGroupOrder = isMainUser && (isOrdered || hasJustConfirmedOrder);

  const isOwnerOfClosedSession = isMainUser && isClosed && !isOwnerOfPlacedGroupOrder;

  const isGroupOrderPlaced = isOrdered || isOwnerOfPlacedGroupOrder;

  // The game fills the wait. A person gets it when they have an order and nothing left to pay before that order is sent.
  const isStillToPay = isPayingParticipant && userTotal > 0 && !hasPaid;
  const isWaitingForSentOrder = userItems.length > 0 && !isStillToPay;

  const gameBlock = isWaitingForSentOrder && sessionCode && <GameLauncher sessionCode={sessionCode} />;

  const getHeroMascot = () => {
    if (isOwnerOfPlacedGroupOrder) {
      return { src: "/mascot/carrying.svg", alt: t("payment.mascot.carryingOrder") };
    }

    if (isOrderLeftOut || isUnpaidParticipantInClosedSession) {
      return { src: "/mascot/sad.svg", alt: t("payment.mascot.crying") };
    }

    if (mustPayToBeIncluded) {
      return { src: "/mascot/to-pay.svg", alt: t("payment.mascot.askingForPayment") };
    }

    return { src: "/mascot/hug.svg", alt: t("payment.mascot.huggingHeart") };
  };

  const heroMascot = getHeroMascot();

  const getPageTitle = () => {
    if (isOwnerOfPlacedGroupOrder) {
      return { title: t("payment.heading.orderPlaced.title"), text: t("payment.heading.orderPlaced.text") };
    }

    if (isOwnerOfClosedSession) {
      return { title: t("payment.heading.ordersClosed.title"), text: t("payment.heading.ordersClosed.text") };
    }

    if (isMainUser && userItems.length === 0) {
      return { title: t("payment.heading.sessionOpen.title"), text: t("payment.heading.sessionOpen.text") };
    }

    if (isMainUser) {
      return {
        title: t("payment.heading.ownerOrderAdded.title"),
        text: t("payment.heading.ownerOrderAdded.text"),
      };
    }

    if (isOrderLeftOut) {
      return { title: t("payment.heading.leftOut.title"), text: t("payment.heading.leftOut.text", { ownerName }) };
    }

    if (isUnpaidParticipantInClosedSession) {
      return { title: t("payment.heading.tooLate.title"), text: t("payment.heading.tooLate.text", { ownerName }) };
    }

    if (mustPayToBeIncluded) {
      return { title: t("payment.heading.toPay.title"), text: t("payment.heading.toPay.text") };
    }

    return getRegisteredOrderPageTitle();
  };

  const getRegisteredOrderPageTitle = () => {
    const thanks = t("payment.heading.registeredText");

    if (isOrdered) {
      return { title: t("payment.heading.confirmed.title"), text: t("payment.heading.confirmed.text") };
    }

    if (isParticipantInClosedSession) {
      return {
        title: t("payment.heading.paidInClosedSession.title"),
        text: t("payment.heading.paidInClosedSession.text", { ownerName }),
      };
    }

    if (isPaidOrderAwaitingGroupOrder) {
      return { title: t("payment.heading.paidTitle"), text: thanks };
    }

    return { title: t("payment.heading.addedTitle"), text: thanks };
  };

  // The payment reference is bank data: it stays the same in every language.
  const nameInPaymentReference = userName || i18n.getFixedT("fr")("payment.unnamedPerson");
  const paymentReference = `OnlyFries ${sessionCode} ${nameInPaymentReference}`;

  // The order summary of a participant
  const orderSummary = !isMainUser && userItems.length > 0 && (
    <OrderReceipt
      title={t("payment.summaryTitle")}
      personName={shownUserName}
      items={userItems}
      serviceFee={serviceFee}
      total={userTotal + serviceFee}
      hasPaid={hasPaid}
      hasJustPaid={hasJustPaid}
    />
  );

  return (
    <div data-testid="confirmation-page" className={`flex-1 ${YELLOW_AREA_CLASSES}`}>
      {isGroupOrderPlaced && !isOrderLeftOut && sessionCode && (
        <ConfirmedOrderRain sessionCode={sessionCode} userId={userId.userId} />
      )}

      <div className="space-y-between pb-section pt-inside">
        {/* The back link is hidden once the session is closed, the group order is placed or the person's order is paid */}
        {!isClosed && !isOrdered && !isOwnerOfPlacedGroupOrder && !hasPaid && (
          // The link is aligned on the left of the session section for the owner, and of the top column for a participant.
          <div data-testid="back-to-menu" className={`text-left ${isMainUser ? SESSION_SECTION_CLASSES : TOP_COLUMN_CLASSES}`}>
            <BackToMenuLink sessionCode={sessionCode} />
          </div>
        )}

        <div className={`space-y-between text-center ${TOP_COLUMN_CLASSES}`}>
          <img
            src={heroMascot.src}
            alt={heroMascot.alt}
            className={`mx-auto h-48 w-48 ${hasJustPaid || hasJustConfirmedOrder ? "motion-safe:animate-mascot-bounce" : ""}`}
          />

          <PageTitle {...getPageTitle()} />

          {!mustPayToBeIncluded && orderSummary}

          {isMainUser && !isClosed && !isOwnerOfPlacedGroupOrder && (
            <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
              <h2 className="font-display text-heading">{t("payment.ownerInstructions.title")}</h2>
              <p>{t("payment.ownerInstructions.text")}</p>
            </div>
          )}

          {!isMainUser && !isOrderLeftOut && !isUnpaidParticipantInClosedSession && (
            /* One block for a participant: status and payment */
            <div className={`space-y-section p-inside ${BLOCK_CLASSES}`}>
              {!mustPayToBeIncluded && <GroupOrderStatus isOrdered={isOrdered} isPolling={isPolling} />}

              {userTotal > 0 && !sessionData?.is_paid_by_company && (
                hasPaid ? (
                  <PaymentDone amount={amount} />
                ) : (
                  <PaymentRequest
                    iban={iban}
                    beneficiaryName={beneficiaryName}
                    amount={amount}
                    paymentReference={paymentReference}
                    isMarkingAsPaid={isMarkingAsPaid}
                    hasMarkingAsPaidFailed={hasMarkingAsPaidFailed}
                    onPaymentConfirmed={markAsPaid}
                  />
                )
              )}
            </div>
          )}

          {!isMainUser && gameBlock}

          {/* While the payment is awaited, it comes right under the title, before the summary */}
          {mustPayToBeIncluded && orderSummary}
        </div>
      </div>

      {isMainUser && (
        <div data-testid="session-section" className={`pb-section ${SESSION_SECTION_CLASSES}`}>
          <SessionDetailsPage
            userId={userId.userId}
            onOrderConfirmed={() => setHasJustConfirmedOrder(true)}
            onSessionStateChange={applySessionState}
          />
        </div>
      )}

      {/* On the owner's page, the game and its podium must not push the orders down */}
      {isMainUser && gameBlock && (
        // On a phone, the game shows nothing: its column must not leave a gap.
        <div className={`pb-section text-center empty:hidden ${TOP_COLUMN_CLASSES}`}>{gameBlock}</div>
      )}
    </div>
  );
};

const BackToMenuLink: React.FC<{ sessionCode: string | undefined }> = ({ sessionCode }) => {
  const { t } = useTranslation();

  return (
    <div>
      <Link to={`/session/${sessionCode}`} className={BLOCK_LINK_CLASSES}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        {t("payment.backToMenu")}
      </Link>
    </div>
  );
};

const PageTitle: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <div className="space-y-tight">
    <h1 className="font-display text-title uppercase">{title}</h1>
    <p>{text}</p>
  </div>
);

const GroupOrderStatus: React.FC<{ isOrdered: boolean; isPolling: boolean }> = ({ isOrdered, isPolling }) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-tight">
      <h2 className="flex items-center justify-center gap-tight font-display text-heading">
        {isPolling && <LoadingSpinner />}
        {isOrdered ? t("payment.groupOrder.placedTitle") : t("payment.groupOrder.awaitedTitle")}
      </h2>
      {isPolling ? (
        <>
          <p>{t("payment.groupOrder.awaitedText")}</p>
          <p className="text-note">{t("payment.groupOrder.automaticCheck")}</p>
        </>
      ) : (
        <p>{t("payment.groupOrder.placedText")}</p>
      )}
    </div>
  );
};

const PaymentDone: React.FC<{ amount: number }> = ({ amount }) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-tight">
      <h2 className="font-display text-heading">{t("payment.done.title")}</h2>
      <p>{t("payment.done.amountPaid", { amount: formatPrice(amount) })}</p>
      <p className="text-note">{t("payment.done.locked")}</p>
      <p className="text-note">{t("payment.done.thanks")}</p>
    </div>
  );
};
