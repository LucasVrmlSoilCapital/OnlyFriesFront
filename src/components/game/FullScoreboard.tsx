import React, { useState } from "react";
import { useFullScoreboard } from "../../hooks/useFullScoreboard";
import { Banner, Button, FriesLoader, ModalWindow } from "../design";
import { ScoreTable } from "./ScoreTable";
import { useTranslation } from "react-i18next";

/** Le bouton et la fenêtre du classement de toujours avec chaque personne. */
export const FullScoreboard: React.FC<{ isScoreSending: boolean }> = ({ isScoreSending }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t("game.fullScoreboard.title")}
      </Button>
      {isOpen && <FullScoreboardWindow isScoreSending={isScoreSending} onClose={close} />}
    </>
  );
};

// Montée à chaque ouverture : le classement est relu à chaque fois.
const FullScoreboardWindow: React.FC<{ isScoreSending: boolean; onClose: () => void }> = ({ isScoreSending, onClose }) => {
  const { t } = useTranslation();
  const fullScoreboardRead = useFullScoreboard(isScoreSending);

  return (
    <ModalWindow title={t("game.fullScoreboard.title")} onCancel={onClose} actions={<Button onClick={onClose}>{t("common.close")}</Button>}>
      {fullScoreboardRead.state === "loading" && (
        <div className="flex justify-center py-between">
          <FriesLoader />
        </div>
      )}
      {fullScoreboardRead.state === "failed" && (
        <Banner variant="alert" tag={t("common.errorTag")}>
          {t("game.fullScoreboard.unavailable")}
        </Banner>
      )}
      {fullScoreboardRead.state === "loaded" && (
        <ScoreTable title={t("game.scoreboard.allTimeTitle")} lines={fullScoreboardRead.scoreLines} location="endScreen" />
      )}
    </ModalWindow>
  );
};
