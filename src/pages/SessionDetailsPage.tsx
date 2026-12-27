import React from "react";
import { useSessionDetails } from "../hooks/useSessionDetails";
import { SessionSummary } from "../components/session/SessionSummary";
import { UserStatusList } from "../components/session/UserStatusList";
import { UserOrderCard } from "../components/session/UserOrderCard";
import { LoadingSpinner } from "../components/ui";
import { getServiceFee } from "../config/serviceFee";

interface SessionDetailsPageProps {
  userId: string;
}

export const SessionDetailsPage: React.FC<SessionDetailsPageProps> = ({
  userId,
}) => {
  const {
    usersWithItems,
    orderedUsers,
    pendingUsers,
    refundedUsers,
    notRefundedUsers,
    isLoading,
    error,
    fritzyLink,
    grandTotal,
    collectedServiceFees,
    orderCount,
    sessionCode,
    isMainUser,
    isPaidByCompany,
    orderingInProgress,
    orderConfirmed,
    markAsOrdered,
  } = useSessionDetails(userId);

  if (isLoading) {
    return (
      <div className="p-4 bg-cream-300 h-screen flex justify-start items-center flex-col">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-neutral-600">
          Chargement des données de session...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-cream-300 h-screen flex justify-center items-center flex-col">
        <div className="bg-error-50 border border-error-200 rounded-lg p-6 max-w-md text-center">
          <h3 className="text-lg font-bold text-error-800 mb-2">Erreur</h3>
          <p className="text-error-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream-300 min-h-screen">
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-warm-800">
            Récapitulatif de la session
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Colonne principale - Commandes par utilisateur */}
          <div className="lg:col-span-2 space-y-6">
            {usersWithItems.length === 0 ? (
              <div className="bg-cream-200 p-6 rounded-lg shadow border border-cream-400 text-center">
                <p className="text-neutral-800">
                  Aucune commande pour le moment
                </p>
              </div>
            ) : (
              usersWithItems.map((userWithItems) => (
                <UserOrderCard
                  key={userWithItems.user.id}
                  userEmail={userWithItems.user.email}
                  userName={userWithItems.user.name}
                  userId={userWithItems.user.id}
                  items={userWithItems.items}
                  serviceFee={getServiceFee({ isOwner: userWithItems.user.id === userId, isPaidByCompany })}
                />
              ))
            )}
          </div>

          {/* Colonne latérale - Résumé et statuts */}
          <div className="space-y-6">
            <SessionSummary
              grandTotal={grandTotal}
              collectedServiceFees={collectedServiceFees}
              orderCount={orderCount}
              fritzyLink={fritzyLink}
              sessionCode={sessionCode}
              isMainUser={isMainUser}
              orderingInProgress={orderingInProgress}
              orderConfirmed={orderConfirmed}
              markAsOrdered={markAsOrdered}
            />

            <UserStatusList
              orderedUsers={orderedUsers}
              pendingUsers={pendingUsers}
              refundedUsers={refundedUsers}
              notRefundedUsers={notRefundedUsers}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
