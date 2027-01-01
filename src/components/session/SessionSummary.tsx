import React from "react";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { Banner, Button, ButtonLink } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { formatPrice } from "../../utils/formatPrice";
import { FritzySetupHelp } from "./FritzySetupHelp";
import type { FailedOwnerStep } from "../../hooks/useSessionDetails";
import type { MenuFailure } from "../../types/menu";

const FAILED_STEP_TEXT_KEYS: Record<FailedOwnerStep, ParseKeys> = {
  closing: "session.failedStep.closing",
  reopening: "session.failedStep.reopening",
  confirmation: "session.failedStep.confirmation",
};

// Without the menu, the Fritzy order link cannot be created.
const MISSING_FRITZY_LINK_TEXT_KEYS: Record<MenuFailure, ParseKeys> = {
  unreachable: "session.missingFritzyLink.unreachable",
  unreadable: "session.missingFritzyLink.unreadable",
};

interface SessionSummaryProps {
  grandTotal: number;
  collectedServiceFees: number;
  orderCount: number;
  fritzyLink?: string;
  menuFailure: MenuFailure | null;
  // Props of the owner's steps: closing, reopening and confirmation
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
  menuFailure,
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
  const { t } = useTranslation();

  // Disabled: the n8n workflow that announces the order in Slack was never finished.
  // const handleFinalize = async () => {
  //   await fetch("https://soilcap.app.n8n.cloud/webhook/finalize-session", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify({ sessionId: sessionCode }),
  //   });
  // };

  const renderFritzyLinkOrMenuFailure = () => {
    if (!isClosed) {
      return null;
    }

    if (menuFailure) {
      return (
        <Banner variant="alert" tag={t("common.errorTag")}>
          {t(MISSING_FRITZY_LINK_TEXT_KEYS[menuFailure])}
        </Banner>
      );
    }

    return (
      fritzyLink && (
        <>
          <ButtonLink href={fritzyLink} target="_blank" rel="noopener noreferrer">
            {t("session.summary.orderOnFritzy")}
          </ButtonLink>
          {isMainUser && <FritzySetupHelp linkLabel={t("start.fritzyHelp.linkOnSessionPage")} />}
        </>
      )
    );
  };

  const renderOwnerStep = () => {
    if (orderConfirmed) {
      return (
        <>
          <p className="font-medium">{t("session.summary.orderConfirmed")}</p>
          {renderFritzyLinkOrMenuFailure()}
        </>
      );
    }

    if (!isClosed) {
      return (
        <Button onClick={closeOrders} busy={isClosingOrReopening}>
          {t("session.summary.closeOrders")}
        </Button>
      );
    }

    return (
      <>
        <Button variant="secondary" onClick={markAsOrdered} busy={orderingInProgress} disabled={orderCount === 0}>
          {orderingInProgress ? t("session.summary.confirmingOrder") : t("session.summary.confirmOrder")}
        </Button>
        <Button variant="secondary" onClick={reopenOrders} busy={isClosingOrReopening}>
          {t("session.summary.reopenOrders")}
        </Button>
      </>
    );
  };

  return (
    <section aria-label={t("session.summary.title")} className={`flex flex-col gap-between p-between text-center ${BLOCK_CLASSES}`}>
      <h3 className="font-display text-heading">{t("session.summary.title")}</h3>
      <div>
        <p className="font-display text-title">{formatPrice(grandTotal)}</p>
        <p>{t("session.summary.orderCount", { count: orderCount })}</p>
        {collectedServiceFees > 0 && (
          <p className="text-note">
            {t("session.summary.collectedServiceFees", { amount: formatPrice(collectedServiceFees) })}
          </p>
        )}
      </div>

      {!orderConfirmed && renderFritzyLinkOrMenuFailure()}

      {isMainUser && renderOwnerStep()}

      {failedOwnerStep && (
        <Banner variant="alert" tag={t("common.errorTag")}>
          {t(FAILED_STEP_TEXT_KEYS[failedOwnerStep])}
        </Banner>
      )}
    </section>
  );
};
