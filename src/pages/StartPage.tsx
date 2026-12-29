import React from "react";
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
  const startPageLogic = useStartPageLogic(userId);

  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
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
            question="La friterie est fermée"
            detail={startPageLogic.createWhileClosedQuestion}
            confirmLabel="Créer la session"
            cancelLabel="Annuler"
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
  const closedStatus = friterieStatus?.isOrderableToday === false ? friterieStatus : null;
  const Mascot = closedStatus ? AsleepMascot : WelcomeMascot;

  return (
    <header className="space-y-between">
      <div className="flex items-center justify-center gap-between">
        {/* Tant que le statut charge, la place de la mascotte reste vide : l'accueil ne s'affiche pas avant l'endormie. */}
        {isFriterieStatusLoading ? <div className={MASCOT_SIZE_CLASSES} /> : <Mascot className={MASCOT_SIZE_CLASSES} />}
        <div className="space-y-tight">
          <h1 className="font-display text-title">Bienvenue sur OnlyFries !</h1>
          <p>Créez ou rejoignez une session pour commander ensemble</p>
        </div>
      </div>
      {closedStatus && (
        <Banner variant="alert" tag="FERMÉ">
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
}) => (
  <SessionBlock title="Créer une session" detail="Démarrez une nouvelle session de commande">
    <Field
      label="IBAN"
      placeholder="Votre IBAN belge (BE) ou français (FR)"
      value={iban}
      onChange={(event) => setIban(event.target.value)}
      error={ibanError}
    />
    <Field
      label="Nom du bénéficiaire"
      placeholder="Le nom du titulaire du compte"
      value={beneficiaryName}
      onChange={(event) => setBeneficiaryName(event.target.value)}
      maxLength={SEPA_BENEFICIARY_NAME_MAX_LENGTH}
    />
    <div className="flex flex-wrap items-center justify-between gap-inside">
      <FriterieName name={chosenFriterie.name} />
      <Button variant="secondary" onClick={openFriteriePicker}>
        Choisir une autre friterie
      </Button>
    </div>
    <Checkbox
      label="C'est la maison qui offre"
      checked={isPaidByCompany}
      onChange={(event) => setIsPaidByCompany(event.target.checked)}
    />
    <Button
      onClick={handleCreateSession}
      busy={isCreatingSession}
      disabled={!!ibanError || !iban.trim() || !beneficiaryName.trim()}
    >
      {isCreatingSession ? "Création en cours..." : "Créer la session"}
    </Button>
    {hasCreationFailed && <ErrorBanner>La session n'a pas pu être créée. Réessayez.</ErrorBanner>}
    <FritzySetupHelp linkLabel="Comment passer la commande sur Fritzy ?" />
  </SessionBlock>
);

const JoinSessionBlock: React.FC<JoinSessionBlockProps> = ({
  sessionCode,
  setSessionCode,
  isJoiningSession,
  hasJoinFailed,
  handleJoinSession,
}) => (
  <SessionBlock title="Rejoindre une session" detail="Entrez le code pour participer">
    <Field
      label="Code de session"
      placeholder="Entrez le code partagé"
      value={sessionCode}
      onChange={(event) => setSessionCode(event.target.value)}
    />
    <Button variant="secondary" onClick={handleJoinSession} busy={isJoiningSession} disabled={!sessionCode}>
      {isJoiningSession ? "Connexion en cours..." : "Rejoindre la session"}
    </Button>
    {hasJoinFailed && (
      <ErrorBanner>Impossible de rejoindre cette session. Vérifiez le code, puis réessayez.</ErrorBanner>
    )}
  </SessionBlock>
);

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

const ErrorBanner: React.FC<{ children: string }> = ({ children }) => (
  <Banner variant="alert" tag="ERREUR">
    {children}
  </Banner>
);
