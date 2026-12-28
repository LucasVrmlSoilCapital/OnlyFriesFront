import React from "react";
import { useSessionDetails } from "../hooks/useSessionDetails";
import { SessionSummary } from "../components/session/SessionSummary";
import { ParticipantList } from "../components/session/ParticipantList";
import { SessionOrders } from "../components/session/SessionOrders";
import { LoadingSpinner } from "../components/ui";

interface SessionDetailsPageProps {
  userId: string;
}

export const SessionDetailsPage: React.FC<SessionDetailsPageProps> = ({
  userId,
}) => {
  const {
    usersWithItems,
    participants,
    isLoading,
    error,
    fritzyLink,
    grandTotal,
    collectedServiceFees,
    orderCount,
    isMainUser,
    isPaidByCompany,
    orderingInProgress,
    orderConfirmed,
    hasConfirmationFailed,
    markAsOrdered,
  } = useSessionDetails(userId);

  if (isLoading) {
    return (
      <div className="p-4 bg-cream-300 flex-1 flex justify-start items-center flex-col">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-neutral-600">
          Chargement des données de session...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-cream-300 flex-1 flex justify-center items-center flex-col">
        <div className="bg-error-50 border border-error-200 rounded-lg p-6 max-w-md text-center">
          <h3 className="text-lg font-bold text-error-800 mb-2">Erreur</h3>
          <p className="text-error-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream-300 flex-1">
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-warm-800">
            Récapitulatif de la session
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Colonne principale - Commandes par utilisateur */}
          <div className="lg:col-span-2 space-y-6">
            <SessionOrders orders={usersWithItems} ownerId={userId} isPaidByCompany={isPaidByCompany} />
          </div>

          {/* Colonne latérale - Résumé et statuts */}
          <div className="space-y-6">
            <SessionSummary
              grandTotal={grandTotal}
              collectedServiceFees={collectedServiceFees}
              orderCount={orderCount}
              fritzyLink={fritzyLink}
              isMainUser={isMainUser}
              orderingInProgress={orderingInProgress}
              orderConfirmed={orderConfirmed}
              hasConfirmationFailed={hasConfirmationFailed}
              markAsOrdered={markAsOrdered}
            />

            <ParticipantList participants={participants} />
          </div>
        </div>
      </div>
    </div>
  );
};
