import React from "react";
import { Banner, Button, ButtonLink } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { formatPrice } from "../../utils/formatPrice";
import type { FailedOwnerStep } from "../../hooks/useSessionDetails";

const FAILURE_MESSAGES: Record<FailedOwnerStep, string> = {
  closing: "La clôture n'a pas pu être enregistrée. Réessayez.",
  reopening: "La réouverture n'a pas pu être enregistrée. Réessayez.",
  confirmation: "La confirmation n'a pas pu être enregistrée. Réessayez.",
};

interface SessionSummaryProps {
  grandTotal: number;
  collectedServiceFees: number;
  orderCount: number;
  fritzyLink?: string;
  // Props des étapes du propriétaire : clôture, réouverture et confirmation
  isMainUser: boolean;
  isClosed: boolean;
  orderingInProgress: boolean;
  isClosingOrReopening: boolean;
  orderConfirmed: boolean;
  failedOwnerStep: FailedOwnerStep | null;
  markAsOrdered: () => void;
  closeOrders: () => void;
  reopenOrders: () => void;
}

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  grandTotal,
  collectedServiceFees,
  orderCount,
  fritzyLink,
  isMainUser,
  isClosed,
  orderingInProgress,
  isClosingOrReopening,
  orderConfirmed,
  failedOwnerStep,
  markAsOrdered,
  closeOrders,
  reopenOrders,
}) => {
  // Désactivé : le workflow n8n qui annonce la commande dans Slack n'a jamais été terminé.
  // const handleFinalize = async () => {
  //   await fetch("https://soilcap.app.n8n.cloud/webhook/finalize-session", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify({ sessionId: sessionCode }),
  //   });
  // };

  const renderOwnerStep = () => {
    if (orderConfirmed) {
      return <p className="font-medium">Commande confirmée ! Les participants le voient sur leur page.</p>;
    }

    if (!isClosed) {
      return <Button onClick={closeOrders} busy={isClosingOrReopening}>Clôturer les commandes</Button>;
    }

    return (
      <>
        <Button variant="secondary" onClick={markAsOrdered} busy={orderingInProgress} disabled={orderCount === 0}>
          {orderingInProgress ? "Confirmation en cours..." : "Confirmer que la commande est passée"}
        </Button>
        <Button variant="secondary" onClick={reopenOrders} busy={isClosingOrReopening}>Rouvrir les commandes</Button>
      </>
    );
  };

  return (
    <section aria-label="Résumé total" className={`flex flex-col gap-between p-between text-center ${BLOCK_CLASSES}`}>
      <h3 className="font-display text-heading">Résumé total</h3>
      <div>
        <p className="font-display text-title">{formatPrice(grandTotal)}</p>
        <p>
          {orderCount} commande{orderCount > 1 ? "s" : ""}
        </p>
        {collectedServiceFees > 0 && (
          <p className="text-note">+ {formatPrice(collectedServiceFees)} de frais de service Fritzy collectés</p>
        )}
      </div>

      {fritzyLink && isClosed && !orderConfirmed && (
        <ButtonLink href={fritzyLink} target="_blank" rel="noopener noreferrer">
          Commander sur Fritzy
        </ButtonLink>
      )}

      {isMainUser && renderOwnerStep()}

      {failedOwnerStep && (
        <Banner variant="alert" tag="ERREUR">
          {FAILURE_MESSAGES[failedOwnerStep]}
        </Banner>
      )}
    </section>
  );
};
