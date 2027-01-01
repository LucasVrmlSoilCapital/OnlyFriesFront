import React from "react";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { i18n } from "../i18n";
import { useNavigate } from "react-router-dom";
import { getUser } from "../api/auth";
import { createSession, joinSession } from "../api/sessions";
import { useFriterie } from "./useFriterie";
import { USUAL_FRITERIE } from "../config/friterie";
import { NearbyFriterie } from "../types/restaurant";
import { getReopeningDayAndTime } from "../utils/friterieStatus";

// Validates a Belgian or French IBAN. Gives the key of its error, or null for a valid IBAN.
const findIbanErrorKey = (iban: string): ParseKeys | null => {
  if (!iban || iban.trim() === '') {
    return "start.iban.required";
  }

  // Remove the spaces and turn to upper case
  const cleanIban = iban.replace(/\s/g, '').toUpperCase();

  // Check that it is a Belgian or French IBAN
  if (!cleanIban.startsWith('BE') && !cleanIban.startsWith('FR')) {
    return "start.iban.unsupportedCountry";
  }

  // Check the length
  if (cleanIban.startsWith('BE') && cleanIban.length !== 16) {
    return "start.iban.belgianLength";
  }
  if (cleanIban.startsWith('FR') && cleanIban.length !== 27) {
    return "start.iban.frenchLength";
  }

  // Check that the characters after the country code are alphanumeric
  const ibanBody = cleanIban.slice(2);
  if (!/^[A-Z0-9]+$/.test(ibanBody)) {
    return "start.iban.invalidCharacters";
  }

  // Check the checksum (IBAN mod-97 algorithm)
  const rearrangedIban = cleanIban.slice(4) + cleanIban.slice(0, 4);
  const numericString = rearrangedIban.replace(/[A-Z]/g, (letter) => {
    return (letter.charCodeAt(0) - 55).toString();
  });

  // Mod 97 for large numbers
  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + parseInt(numericString[i])) % 97;
  }

  if (remainder !== 1) {
    return "start.iban.wrongChecksum";
  }

  return null;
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
  const { t } = useTranslation();
  const [sessionCode, setSessionCode] = React.useState<string>("");
  const [iban, setIban] = React.useState<string>(() => localStorage.getItem(IBAN_STORAGE_KEY) ?? "");
  const [ibanErrorKey, setIbanErrorKey] = React.useState<ParseKeys | null>(null);
  const [beneficiaryName, setBeneficiaryName] = React.useState<string>(
    () => localStorage.getItem(BENEFICIARY_NAME_STORAGE_KEY) ?? ""
  );
  const [isPaidByCompany, setIsPaidByCompany] = React.useState<boolean>(false);
  const [isCreatingSession, setIsCreatingSession] = React.useState<boolean>(false);
  const [isJoiningSession, setIsJoiningSession] = React.useState<boolean>(false);
  // null when there is nothing to confirm.
  const [creationToConfirm, setCreationToConfirm] = React.useState<{ reopensAt: Date | null } | null>(null);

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

  // Validate the IBAN as it is typed
  const handleIbanChange = (value: string) => {
    setIban(value);
    if (value.trim() === '') {
      setIbanErrorKey(null);
      return;
    }
    
    setIbanErrorKey(findIbanErrorKey(value));
  };

  const handleCreateSession = async () => {
    setHasCreationFailed(false);

    // Validate the IBAN before creating the session
    const errorKey = findIbanErrorKey(iban);
    if (errorKey !== null) {
      setIbanErrorKey(errorKey);
      return;
    }

    if (friterieStatus !== null && !friterieStatus.isOrderableToday) {
      setCreationToConfirm({ reopensAt: friterieStatus.reopensAt });
      return;
    }

    await createAndOpenSession();
  };

  const confirmCreateWhileClosed = async () => {
    setCreationToConfirm(null);
    await createAndOpenSession();
  };

  const cancelCreateWhileClosed = () => setCreationToConfirm(null);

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

  // The texts are written at each render, so that they follow the language.
  const ibanError = ibanErrorKey === null ? "" : t(ibanErrorKey);
  const createWhileClosedQuestion =
    creationToConfirm === null ? null : formatCreateWhileClosedQuestion(creationToConfirm.reopensAt);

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