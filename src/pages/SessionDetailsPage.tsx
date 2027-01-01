import React from "react";
import { useTranslation } from "react-i18next";
import { useSessionDetails } from "../hooks/useSessionDetails";
import { useFriterie } from "../hooks/useFriterie";
import { FriterieName } from "../components/session/FriterieName";
import { SessionSummary } from "../components/session/SessionSummary";
import { ParticipantList } from "../components/session/ParticipantList";
import { SessionOrders } from "../components/session/SessionOrders";
import { SessionLoadFailureBanner } from "../components/session/SessionLoadFailureBanner";
import { FriesLoader } from "../components/design";
import { SessionState } from "../types/session";

interface SessionDetailsPageProps {
  userId: string;
  onOrderConfirmed?: () => void;
  onSessionStateChange?: (sessionState: SessionState) => void;
}

export const SessionDetailsPage: React.FC<SessionDetailsPageProps> = ({
  userId,
  onOrderConfirmed,
  onSessionStateChange,
}) => {
  const { t } = useTranslation();
  const {
    usersWithItems,
    participants,
    isLoading,
    hasLoadFailed,
    fritzyLink,
    menuFailure,
    grandTotal,
    collectedServiceFees,
    orderCount,
    isMainUser,
    isPaidByCompany,
    sessionData,
    isClosed,
    orderingInProgress,
    isClosingOrReopening,
    orderConfirmed,
    failedOwnerStep,
    markAsOrdered,
    closeOrders,
    reopenOrders,
  } = useSessionDetails(userId, onOrderConfirmed, onSessionStateChange);
  const { friterieName } = useFriterie(sessionData?.friterieId);

  if (isLoading) {
    return (
      <div className="flex justify-center py-section">
        <FriesLoader />
      </div>
    );
  }

  if (hasLoadFailed) {
    return <SessionLoadFailureBanner />;
  }

  return (
    <div className="space-y-between text-left">
      <div className="space-y-tight text-center">
        <h2 className="font-display text-heading uppercase">{t("session.title")}</h2>
        <FriterieName name={friterieName} />
      </div>

      <div data-testid="session-columns" className="grid grid-cols-1 items-start gap-between lg:grid-cols-[minmax(0,1fr)_26rem] lg:pr-[3px]">
        {/* On a wide screen, the 3px right margin leaves room for the shadow of the blocks: both edges of the section, shadow included, are at the same distance from the edges of the page. */}
        {/* On a phone these two blocks come before the orders; on a wide screen, they are on the right. */}
        <div data-testid="session-blocks" className="space-y-between lg:order-last">
          <SessionSummary
            grandTotal={grandTotal}
            collectedServiceFees={collectedServiceFees}
            orderCount={orderCount}
            fritzyLink={fritzyLink}
            menuFailure={menuFailure}
            isMainUser={isMainUser}
            isClosed={isClosed}
            orderingInProgress={orderingInProgress}
            isClosingOrReopening={isClosingOrReopening}
            orderConfirmed={orderConfirmed}
            failedOwnerStep={failedOwnerStep}
            markAsOrdered={markAsOrdered}
            closeOrders={closeOrders}
            reopenOrders={reopenOrders}
          />

          <ParticipantList participants={participants} />
        </div>

        <SessionOrders orders={usersWithItems} ownerId={userId} isPaidByCompany={isPaidByCompany} />
      </div>
    </div>
  );
};
