import React, { useEffect, useRef, useState } from "react";
import { Button, FriesLoader } from "../design";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { GameWindowFrame } from "./GameWindowFrame";

type GameWindowModule = typeof import("./GameWindow");

interface LazyGameWindowProps {
  sessionCode?: string;
  onClose: () => void;
}

/** La fenêtre de jeu, dont le code n'est chargé qu'à son ouverture : un indicateur de chargement s'affiche en attendant. */
export const LazyGameWindow: React.FC<LazyGameWindowProps> = (props) => {
  const [gameWindowModule, setGameWindowModule] = useState<GameWindowModule>();
  const loadingWindowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // La préparation de la carte occupe le navigateur : le jeu n'est monté qu'une fois l'indicateur de chargement affiché.
    Promise.all([import("./GameWindow"), nextPaint()]).then(([loadedModule]) => setGameWindowModule(loadedModule));
  }, []);

  // Le focus va à la fenêtre pendant le chargement, et revient où il était à sa fermeture.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    loadingWindowRef.current?.focus();

    return () => opener?.focus();
  }, []);

  return gameWindowModule ? <gameWindowModule.GameWindow {...props} /> : <LoadingGameWindow windowRef={loadingWindowRef} onClose={props.onClose} />;
};

/** Tient sa promesse une fois que le navigateur a peint ce qui est à l'écran. */
const nextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    // Une demande d'image passe juste avant la peinture : la tâche qu'elle programme passe après.
    requestAnimationFrame(() => setTimeout(resolve));
  });

interface LoadingGameWindowProps {
  windowRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
}

const LoadingGameWindow: React.FC<LoadingGameWindowProps> = ({ windowRef, onClose }) => {
  useEscapeKey(onClose, true);

  return (
    <GameWindowFrame
      windowRef={windowRef}
      actions={
        <Button variant="secondary" shape="round" aria-label="Fermer le jeu" onClick={onClose}>
          ×
        </Button>
      }
    >
      <div className="absolute inset-0 flex items-center justify-center bg-block">
        <div className="animate-loader-appear">
          <FriesLoader />
        </div>
      </div>
    </GameWindowFrame>
  );
};
