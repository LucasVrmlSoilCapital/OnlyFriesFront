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
    import("./GameWindow").then(setGameWindowModule);
  }, []);

  // Le focus va à la fenêtre pendant le chargement, et revient où il était à sa fermeture.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    loadingWindowRef.current?.focus();

    return () => opener?.focus();
  }, []);

  return gameWindowModule ? <gameWindowModule.GameWindow {...props} /> : <LoadingGameWindow windowRef={loadingWindowRef} onClose={props.onClose} />;
};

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
        <FriesLoader />
      </div>
    </GameWindowFrame>
  );
};
