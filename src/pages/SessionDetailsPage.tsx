import React from "react";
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
        <h2 className="font-display text-heading uppercase">La session</h2>
        <FriterieName name={friterieName} />
      </div>

      <div data-testid="session-columns" className="grid grid-cols-1 items-start gap-between lg:grid-cols-[minmax(0,1fr)_26rem] lg:pr-[3px]">
        {/* Sur grand écran, la marge droite de 3px laisse la place à l'ombre des blocs : les deux bords de la section, ombre comprise, sont à la même distance des bords de la page. */}
        {/* Sur téléphone ces deux blocs passent avant les commandes ; sur grand écran, ils sont à droite. */}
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
