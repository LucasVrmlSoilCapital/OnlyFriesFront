import React, { lazy, Suspense, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { SessionPodium } from "./SessionPodium";

// Le code du jeu n'est chargé qu'à l'ouverture de sa fenêtre.
const GameWindow = lazy(() => import("./GameWindow").then((module) => ({ default: module.GameWindow })));

export const GameLauncher: React.FC<{ sessionCode: string }> = ({ sessionCode }) => {
  const canPlay = useCanPlayGame();
  const [isOpen, setIsOpen] = useState(false);
  // La transition reste en cours tant que le code de la fenêtre se charge.
  const [isLoadingWindow, startLoading] = useTransition();
  const openButtonRef = useRef<HTMLButtonElement | null>(null);

  // Le bouton occupé perd le focus avant que la fenêtre ne le note : il lui est rendu à la fermeture.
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
    startLoading(() => setIsOpen(true));
  };

  return (
    <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
      <h2 className="font-display text-heading">En attendant vos frites</h2>
      <p>Les légumes attaquent la friterie. La mascotte a besoin de vous.</p>
      <SessionPodium sessionCode={sessionCode} isGameOpen={isOpen} />
      <Button onClick={open} busy={isLoadingWindow}>
        Jouer en attendant
      </Button>
      <Suspense fallback={null}>
        {isOpen && <GameWindow sessionCode={sessionCode} onClose={() => setIsOpen(false)} />}
      </Suspense>
    </div>
  );
};
