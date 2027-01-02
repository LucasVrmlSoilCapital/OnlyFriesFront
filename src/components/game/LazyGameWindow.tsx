import React, { useEffect, useRef, useState } from "react";
import { Button, FriesLoader } from "../design";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { GameWindowFrame } from "./GameWindowFrame";
import { nextPaint } from "./nextPaint";
import type { GameArt } from "./draw/gameArt";
import { useTranslation } from "react-i18next";

type GameWindowModule = typeof import("./GameWindow");

// En deçà, l'indicateur de chargement ne se lit pas : il passe comme un éclair.
const LOADER_MINIMUM_MS = 500;
// Les premières images du jeu sont les plus lentes : elles passent sous l'indicateur de chargement.
const WARM_UP_FRAMES = 15;

interface LazyGameWindowProps {
  sessionCode?: string;
  onClose: () => void;
}

/**
 * La fenêtre de jeu, dont le code n'est chargé qu'à son ouverture. Un indicateur de chargement la couvre tant que
 * tout ce que le jeu montre à ses débuts n'est pas prêt.
 */
export const LazyGameWindow: React.FC<LazyGameWindowProps> = (props) => {
  const [gameWindowModule, setGameWindowModule] = useState<GameWindowModule>();
  const [isReady, setIsReady] = useState(false);
  const artRef = useRef<GameArt | null>(null);
  const loadingWindowRef = useRef<HTMLDivElement>(null);
  // À la place que prendra le jeu.
  const warmUpCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const closing = new AbortController();
    const loaderMinimumElapsed = new Promise((resolve) => setTimeout(resolve, LOADER_MINIMUM_MS));

    const prepareThenShow = async () => {
      const warmUpCanvas = warmUpCanvasRef.current!;
      // La préparation occupe le navigateur : elle ne commence qu'une fois l'indicateur de chargement affiché.
      const [loadedModule, { prepareGameArt }] = await Promise.all([import("./GameWindow"), import("./draw/gameArt"), nextPaint()]);
      artRef.current = await prepareGameArt(warmUpCanvas, closing.signal);
      if (closing.signal.aborted) {
        return;
      }

      setGameWindowModule(loadedModule);
      await Promise.all([framesPainted(WARM_UP_FRAMES), loaderMinimumElapsed]);
      setIsReady(true);
    };

    prepareThenShow();

    return () => closing.abort();
  }, []);

  // Le focus va à la fenêtre pendant le chargement, et revient où il était à sa fermeture.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    loadingWindowRef.current?.focus();

    return () => opener?.focus();
  }, []);

  return (
    <>
      {gameWindowModule && <gameWindowModule.GameWindow {...props} artRef={artRef} isCovered={!isReady} />}
      {!isReady && (
        <LoadingGameWindow
          windowRef={loadingWindowRef}
          warmUpCanvasRef={warmUpCanvasRef}
          isOverGameWindow={gameWindowModule !== undefined}
          onClose={props.onClose}
        />
      )}
    </>
  );
};

/** Tient sa promesse après ce nombre d'images du navigateur. */
const framesPainted = async (count: number): Promise<void> => {
  for (let frame = 0; frame < count; frame++) {
    await nextPaint();
  }
};

interface LoadingGameWindowProps {
  windowRef: React.RefObject<HTMLDivElement | null>;
  warmUpCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  isOverGameWindow: boolean;
  onClose: () => void;
}

const LoadingGameWindow: React.FC<LoadingGameWindowProps> = ({ windowRef, warmUpCanvasRef, isOverGameWindow, onClose }) => {
  const { t } = useTranslation();
  useEscapeKey(onClose, true);

  return (
    <GameWindowFrame
      windowRef={windowRef}
      isOverGameWindow={isOverGameWindow}
      actions={
        <Button variant="secondary" shape="round" aria-label={t("game.close")} onClick={onClose}>
          ×
        </Button>
      }
    >
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-block">
        <FriesLoader />
      </div>
      {/* Sous l'indicateur de chargement : les dessins préparés y sont posés. */}
      <canvas ref={warmUpCanvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    </GameWindowFrame>
  );
};
