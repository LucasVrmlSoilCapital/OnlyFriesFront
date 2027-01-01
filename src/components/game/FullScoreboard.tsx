import React, { useState } from "react";
import { useFullScoreboard } from "../../hooks/useFullScoreboard";
import { Banner, Button, FriesLoader, ModalWindow } from "../design";
import { ScoreTable } from "./ScoreTable";

const TITLE = "Tout le classement";

/** Le bouton et la fenêtre du classement de toujours avec chaque personne. */
export const FullScoreboard: React.FC<{ isScoreSending: boolean }> = ({ isScoreSending }) => {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {TITLE}
      </Button>
      {isOpen && <FullScoreboardWindow isScoreSending={isScoreSending} onClose={close} />}
    </>
  );
};

// Montée à chaque ouverture : le classement est relu à chaque fois.
const FullScoreboardWindow: React.FC<{ isScoreSending: boolean; onClose: () => void }> = ({ isScoreSending, onClose }) => {
  const fullScoreboardRead = useFullScoreboard(isScoreSending);

  return (
    <ModalWindow title={TITLE} onCancel={onClose} actions={<Button onClick={onClose}>Fermer</Button>}>
      {fullScoreboardRead.state === "loading" && (
        <div className="flex justify-center py-between">
          <FriesLoader />
        </div>
      )}
      {fullScoreboardRead.state === "failed" && (
        <Banner variant="alert" tag="ERREUR">
          Le classement n'est pas disponible pour le moment. Réessayez plus tard.
        </Banner>
      )}
      {fullScoreboardRead.state === "loaded" && (
        <ScoreTable title="Depuis toujours" lines={fullScoreboardRead.scoreLines} location="endScreen" />
      )}
    </ModalWindow>
  );
};
