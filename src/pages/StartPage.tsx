import React from "react";
import { useTranslation } from "react-i18next";
import { AsleepMascot, Banner, Button, Checkbox, ConfirmationModal, Field, WelcomeMascot } from "../components/design";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import { FriteriePicker } from "../components/session/FriteriePicker";
import { FriterieName } from "../components/session/FriterieName";
import { FritzySetupHelp } from "../components/session/FritzySetupHelp";
import { useStartPageLogic } from "../hooks";
import { SEPA_BENEFICIARY_NAME_MAX_LENGTH } from "../hooks/useSepaQrLogic";
import { FriterieStatus } from "../types/restaurant";
import { formatFriterieClosedMessage } from "../utils/friterieStatus";

type StartPageLogic = ReturnType<typeof useStartPageLogic>;

type CreateSessionBlockProps = Pick<
  StartPageLogic,
  | "iban"
  | "setIban"
  | "ibanError"
  | "beneficiaryName"
  | "setBeneficiaryName"
  | "isPaidByCompany"
  | "setIsPaidByCompany"
  | "isCreatingSession"
  | "hasCreationFailed"
  | "handleCreateSession"
  | "chosenFriterie"
  | "openFriteriePicker"
>;

type JoinSessionBlockProps = Pick<
  StartPageLogic,
  "sessionCode" | "setSessionCode" | "isJoiningSession" | "hasJoinFailed" | "handleJoinSession"
>;

export const StartPage = (userId: any) => {
  const { t } = useTranslation();
  const startPageLogic = useStartPageLogic(userId);

  // The negative margin takes the yellow background behind the scalloped edge of the top bar.
  return (
    <div className="-mt-6 flex-1 bg-page pt-6 text-left font-body text-body text-ink">
      <div className="mx-auto max-w-4xl space-y-between px-edge pb-section pt-between">
        <StartPageHeader
          friterieStatus={startPageLogic.friterieStatus}
          isFriterieStatusLoading={startPageLogic.isFriterieStatusLoading}
        />
        <div className="grid items-start gap-between lg:grid-cols-2">
          <CreateSessionBlock
            iban={startPageLogic.iban}
            setIban={startPageLogic.setIban}
            ibanError={startPageLogic.ibanError}
            beneficiaryName={startPageLogic.beneficiaryName}
            setBeneficiaryName={startPageLogic.setBeneficiaryName}
            isPaidByCompany={startPageLogic.isPaidByCompany}
            setIsPaidByCompany={startPageLogic.setIsPaidByCompany}
            isCreatingSession={startPageLogic.isCreatingSession}
            hasCreationFailed={startPageLogic.hasCreationFailed}
            handleCreateSession={startPageLogic.handleCreateSession}
            chosenFriterie={startPageLogic.chosenFriterie}
            openFriteriePicker={startPageLogic.openFriteriePicker}
          />
          <JoinSessionBlock
            sessionCode={startPageLogic.sessionCode}
            setSessionCode={startPageLogic.setSessionCode}
            isJoiningSession={startPageLogic.isJoiningSession}
            hasJoinFailed={startPageLogic.hasJoinFailed}
            handleJoinSession={startPageLogic.handleJoinSession}
          />
        </div>
        {startPageLogic.isChoosingFriterie && (
          <FriteriePicker
            chosenFriterieId={startPageLogic.chosenFriterie.id}
            onChoose={startPageLogic.chooseFriterie}
            onCancel={startPageLogic.closeFriteriePicker}
          />
        )}
        {startPageLogic.createWhileClosedQuestion && (
          <ConfirmationModal
            question={t("start.closedConfirmation.title")}
            detail={startPageLogic.createWhileClosedQuestion}
            confirmLabel={t("start.createSession.submit")}
            cancelLabel={t("common.cancel")}
            onConfirm={startPageLogic.confirmCreateWhileClosed}
            onCancel={startPageLogic.cancelCreateWhileClosed}
          />
        )}
      </div>
    </div>
  );
};

interface StartPageHeaderProps {
  friterieStatus: FriterieStatus | null;
  isFriterieStatusLoading: boolean;
}

const MASCOT_SIZE_CLASSES = "aspect-[320/300] h-28 shrink-0 sm:h-40";

const StartPageHeader: React.FC<StartPageHeaderProps> = ({ friterieStatus, isFriterieStatusLoading }) => {
  const { t } = useTranslation();
  const closedStatus = friterieStatus?.isOrderableToday === false ? friterieStatus : null;
  const Mascot = closedStatus ? AsleepMascot : WelcomeMascot;

  return (
    <header className="space-y-between">
      <div className="flex items-center justify-center gap-between">
        {/* While the status loads, the mascot's place stays empty: the waving one does not show before the sleeping one. */}
        {isFriterieStatusLoading ? <div className={MASCOT_SIZE_CLASSES} /> : <Mascot className={MASCOT_SIZE_CLASSES} />}
        <div className="space-y-tight">
          <h1 className="font-display text-title">{t("start.header.title")}</h1>
          <p>{t("start.header.subtitle")}</p>
        </div>
      </div>
      {closedStatus && (
        <Banner variant="alert" tag={t("common.closedTag")}>
          {formatFriterieClosedMessage(closedStatus.reopensAt)}
        </Banner>
      )}
    </header>
  );
};

const CreateSessionBlock: React.FC<CreateSessionBlockProps> = ({
  iban,
  setIban,
  ibanError,
  beneficiaryName,
  setBeneficiaryName,
  isPaidByCompany,
  setIsPaidByCompany,
  isCreatingSession,
  hasCreationFailed,
  handleCreateSession,
  chosenFriterie,
  openFriteriePicker,
}) => {
  const { t } = useTranslation();

  return (
    <SessionBlock title={t("start.createSession.title")} detail={t("start.createSession.intro")}>
      <Field
        label={t("start.iban.label")}
        placeholder={t("start.iban.placeholder")}
        value={iban}
        onChange={(event) => setIban(event.target.value)}
        error={ibanError}
      />
      <Field
        label={t("start.beneficiaryName.label")}
        placeholder={t("start.beneficiaryName.placeholder")}
        value={beneficiaryName}
        onChange={(event) => setBeneficiaryName(event.target.value)}
        maxLength={SEPA_BENEFICIARY_NAME_MAX_LENGTH}
      />
      <div className="flex flex-wrap items-center justify-between gap-inside">
        <FriterieName name={chosenFriterie.name} />
        <Button variant="secondary" onClick={openFriteriePicker}>
          {t("start.friterie.chooseAnother")}
        </Button>
      </div>
      <Checkbox
        label={t("start.paidByCompany")}
        checked={isPaidByCompany}
        onChange={(event) => setIsPaidByCompany(event.target.checked)}
      />
      <Button
        onClick={handleCreateSession}
        busy={isCreatingSession}
        disabled={!!ibanError || !iban.trim() || !beneficiaryName.trim()}
      >
        {isCreatingSession ? t("start.createSession.submitting") : t("start.createSession.submit")}
      </Button>
      {hasCreationFailed && <ErrorBanner>{t("start.createSession.failed")}</ErrorBanner>}
      <FritzySetupHelp linkLabel={t("start.fritzyHelp.link")} />
    </SessionBlock>
  );
};

const JoinSessionBlock: React.FC<JoinSessionBlockProps> = ({
  sessionCode,
  setSessionCode,
  isJoiningSession,
  hasJoinFailed,
  handleJoinSession,
}) => {
  const { t } = useTranslation();

  return (
    <SessionBlock title={t("start.joinSession.title")} detail={t("start.joinSession.intro")}>
      <Field
        label={t("start.joinSession.codeLabel")}
        placeholder={t("start.joinSession.codePlaceholder")}
        value={sessionCode}
        onChange={(event) => setSessionCode(event.target.value)}
      />
      <Button variant="secondary" onClick={handleJoinSession} busy={isJoiningSession} disabled={!sessionCode}>
        {isJoiningSession ? t("start.joinSession.submitting") : t("start.joinSession.submit")}
      </Button>
      {hasJoinFailed && <ErrorBanner>{t("start.joinSession.failed")}</ErrorBanner>}
    </SessionBlock>
  );
};

const SessionBlock: React.FC<{ title: string; detail: string; children: React.ReactNode }> = ({
  title,
  detail,
  children,
}) => (
  <section aria-label={title} className={`flex flex-col gap-between p-between ${BLOCK_CLASSES}`}>
    <div className="space-y-tight">
      <h2 className="font-display text-heading">{title}</h2>
      <p>{detail}</p>
    </div>
    {children}
  </section>
);

const ErrorBanner: React.FC<{ children: string }> = ({ children }) => {
  const { t } = useTranslation();

  return (
    <Banner variant="alert" tag={t("common.errorTag")}>
      {children}
    </Banner>
  );
};
