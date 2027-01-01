import React, { useEffect, useRef, useState } from "react";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { LazyGameWindow } from "./LazyGameWindow";
import { SessionPodium } from "./SessionPodium";

export const GameLauncher: React.FC<{ sessionCode: string }> = ({ sessionCode }) => {
  const canPlay = useCanPlayGame();
  const [isOpen, setIsOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);

  // Dans certains navigateurs, un clic ne donne pas le focus au bouton : à la fermeture, le focus lui est donc donné ici.
  useEffect(() => {
    if (!isOpen) {
      openButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Une partie ouverte continue quand la fenêtre du navigateur rétrécit.
  if (!canPlay && !isOpen) {
    return null;
  }

  const open = (event: React.MouseEvent<HTMLButtonElement>) => {
    openButtonRef.current = event.currentTarget;
    setIsOpen(true);
  };

  return (
    <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
      <h2 className="font-display text-heading">En attendant vos frites</h2>
      <p>Les légumes attaquent la friterie. Bintje a besoin de vous.</p>
      <SessionPodium sessionCode={sessionCode} isGameOpen={isOpen} />
      <Button onClick={open}>
        Jouer en attendant
      </Button>
      {isOpen && <LazyGameWindow sessionCode={sessionCode} onClose={() => setIsOpen(false)} />}
    </div>
  );
};
