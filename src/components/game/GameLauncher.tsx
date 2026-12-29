import React, { lazy, Suspense, useState } from "react";
import { Button, LoadingSpinner } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";

// Le code du jeu n'est chargé qu'à l'ouverture de sa fenêtre.
const GameWindow = lazy(() => import("./GameWindow").then((module) => ({ default: module.GameWindow })));

export const GameLauncher: React.FC<{ sessionCode: string }> = ({ sessionCode }) => {
  const canPlay = useCanPlayGame();
  const [isOpen, setIsOpen] = useState(false);

  // Une partie ouverte continue quand la fenêtre du navigateur rétrécit.
  if (!canPlay && !isOpen) {
    return null;
  }

  return (
    <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
      <h2 className="font-display text-heading">En attendant vos frites</h2>
      <p>Les légumes attaquent la friterie. La mascotte a besoin de vous.</p>
      <Button onClick={() => setIsOpen(true)}>Jouer en attendant</Button>
      {isOpen && (
        <Suspense fallback={<LoadingSpinner />}>
          <GameWindow sessionCode={sessionCode} onClose={() => setIsOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
