import React, { useState } from "react";
import { useFullScoreboard } from "../../hooks/useFullScoreboard";
import { Button, ModalWindow } from "../design";
import { ScoreTable } from "./ScoreTable";

const TITLE = "Tout le classement";

/** Le bouton et la fenêtre du classement de toujours avec chaque personne. */
export const FullScoreboard: React.FC = () => {
  const scoreLines = useFullScoreboard();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  if (scoreLines === null) {
    return null;
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {TITLE}
      </Button>
      {isOpen && (
        <ModalWindow title={TITLE} onCancel={close} actions={<Button onClick={close}>Fermer</Button>}>
          <ScoreTable title="Depuis toujours" lines={scoreLines} location="endScreen" />
        </ModalWindow>
      )}
    </>
  );
};
