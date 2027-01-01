import React from "react";
import { i18n } from "../i18n";
import { useNavigate } from "react-router-dom";
import { getUser } from "../api/auth";
import { createSession, joinSession } from "../api/sessions";
import { useFriterie } from "./useFriterie";
import { USUAL_FRITERIE } from "../config/friterie";
import { NearbyFriterie } from "../types/restaurant";
import { getReopeningDayAndTime } from "../utils/friterieStatus";

// Fonction pour valider un IBAN belge ou français
const validateIban = (iban: string): { isValid: boolean; error?: string } => {
  if (!iban || iban.trim() === '') {
    return { isValid: false, error: "L'IBAN est requis" };
  }

  // Supprimer les espaces et convertir en majuscules
  const cleanIban = iban.replace(/\s/g, '').toUpperCase();

  // Vérifier si c'est un IBAN belge ou français
  if (!cleanIban.startsWith('BE') && !cleanIban.startsWith('FR')) {
    return { isValid: false, error: "Seuls les IBAN belges (BE) et français (FR) sont acceptés" };
  }

  // Vérifier la longueur
  if (cleanIban.startsWith('BE') && cleanIban.length !== 16) {
    return { isValid: false, error: "Un IBAN belge doit contenir 16 caractères" };
  }
  if (cleanIban.startsWith('FR') && cleanIban.length !== 27) {
    return { isValid: false, error: "Un IBAN français doit contenir 27 caractères" };
  }

  // Vérifier que les caractères après le code pays sont alphanumériques
  const ibanBody = cleanIban.slice(2);
  if (!/^[A-Z0-9]+$/.test(ibanBody)) {
    return { isValid: false, error: "L'IBAN contient des caractères invalides" };
  }

  // Vérification de la somme de contrôle (algorithme IBAN mod-97)
  const rearrangedIban = cleanIban.slice(4) + cleanIban.slice(0, 4);
  const numericString = rearrangedIban.replace(/[A-Z]/g, (letter) => {
    return (letter.charCodeAt(0) - 55).toString();
  });

  // Calcul mod 97 pour les grands nombres
  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + parseInt(numericString[i])) % 97;
  }

  if (remainder !== 1) {
    return { isValid: false, error: "L'IBAN est invalide (somme de contrôle incorrecte)" };
  }

  return { isValid: true };
};

const formatCreateWhileClosedQuestion = (reopensAt: Date | null): string => {
  if (reopensAt === null) {
    return i18n.t("start.closedConfirmation.question");
  }

  return i18n.t("start.closedConfirmation.questionWithReopening", getReopeningDayAndTime(reopensAt));
};

type ChosenFriterie = Pick<NearbyFriterie, "id" | "name">;

const IBAN_STORAGE_KEY = "onlyfries.iban";
const BENEFICIARY_NAME_STORAGE_KEY = "onlyfries.beneficiary_name";

export const useStartPageLogic = (userId: any) => {
  const [sessionCode, setSessionCode] = React.useState<string>("");
  const [iban, setIban] = React.useState<string>(() => localStorage.getItem(IBAN_STORAGE_KEY) ?? "");
  const [ibanError, setIbanError] = React.useState<string>("");
  const [beneficiaryName, setBeneficiaryName] = React.useState<string>(
    () => localStorage.getItem(BENEFICIARY_NAME_STORAGE_KEY) ?? ""
  );
  const [isPaidByCompany, setIsPaidByCompany] = React.useState<boolean>(false);
  const [isCreatingSession, setIsCreatingSession] = React.useState<boolean>(false);
  const [isJoiningSession, setIsJoiningSession] = React.useState<boolean>(false);
  // null quand rien n'est demandé.
  const [createWhileClosedQuestion, setCreateWhileClosedQuestion] = React.useState<string | null>(null);

  const [hasCreationFailed, setHasCreationFailed] = React.useState<boolean>(false);
  const [hasJoinFailed, setHasJoinFailed] = React.useState<boolean>(false);

  const [chosenFriterie, setChosenFriterie] = React.useState<ChosenFriterie>(USUAL_FRITERIE);
  const [isChoosingFriterie, setIsChoosingFriterie] = React.useState<boolean>(false);

  const navigate = useNavigate();
  const { friterieStatus, isFriterieStatusLoading } = useFriterie(chosenFriterie.id);

  const openFriteriePicker = () => setIsChoosingFriterie(true);

  const closeFriteriePicker = () => setIsChoosingFriterie(false);

  const chooseFriterie = (friterie: ChosenFriterie) => {
    setChosenFriterie(friterie);
    closeFriteriePicker();
  };

  // Valider l'IBAN en temps réel
  const handleIbanChange = (value: string) => {
    setIban(value);
    if (value.trim() === '') {
      setIbanError('');
      return;
    }
    
    const validation = validateIban(value);
    setIbanError(validation.isValid ? '' : validation.error || '');
  };

  const handleCreateSession = async () => {
    setHasCreationFailed(false);

    // Valider l'IBAN avant de créer la session
    const validation = validateIban(iban);
    if (!validation.isValid) {
      setIbanError(validation.error || "IBAN invalide");
      return;
    }

    if (friterieStatus !== null && !friterieStatus.isOrderableToday) {
      setCreateWhileClosedQuestion(formatCreateWhileClosedQuestion(friterieStatus.reopensAt));
      return;
    }

    await createAndOpenSession();
  };

  const confirmCreateWhileClosed = async () => {
    setCreateWhileClosedQuestion(null);
    await createAndOpenSession();
  };

  const cancelCreateWhileClosed = () => setCreateWhileClosedQuestion(null);

  const createAndOpenSession = async () => {
    setIsCreatingSession(true);
    try {
      const user = await getUser();
      if (!user.data.user?.id) {
        throw new Error("User ID is undefined");
      }
      const session = await createSession({ iban, beneficiaryName, isPaidByCompany, friterieId: chosenFriterie.id });
      localStorage.setItem(IBAN_STORAGE_KEY, iban);
      localStorage.setItem(BENEFICIARY_NAME_STORAGE_KEY, beneficiaryName);

      if (session.data.code) {
        navigate(`/session/${session.data.code}`);
      } else {
        setHasCreationFailed(true);
      }
    } catch (error) {
      setHasCreationFailed(true);
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleJoinSession = async () => {
    setHasJoinFailed(false);
    setIsJoiningSession(true);
    try {
      const { data } = await joinSession(sessionCode);
      if (data) {
        navigate(`/session/${sessionCode}`);
      } else {
        setHasJoinFailed(true);
      }
    } catch (error) {
      setHasJoinFailed(true);
    } finally {
      setIsJoiningSession(false);
    }
  };

  return {
    // State
    sessionCode,
    setSessionCode,
    iban,
    setIban: handleIbanChange,
    ibanError,
    beneficiaryName,
    setBeneficiaryName,
    isPaidByCompany,
    setIsPaidByCompany,
    isCreatingSession,
    isJoiningSession,
    friterieStatus,
    isFriterieStatusLoading,
    createWhileClosedQuestion,
    hasCreationFailed,
    hasJoinFailed,
    chosenFriterie,
    isChoosingFriterie,
    
    // Actions
    openFriteriePicker,
    closeFriteriePicker,
    chooseFriterie,
    handleCreateSession,
    confirmCreateWhileClosed,
    cancelCreateWhileClosed,
    handleJoinSession,
  };
}; 