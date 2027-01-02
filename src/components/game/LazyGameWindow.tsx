import React, { useEffect, useRef, useState } from "react";
import { Button, FriesLoader } from "../design";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { GameWindowFrame } from "./GameWindowFrame";
import { nextPaint } from "./nextPaint";
import type { GameArt } from "./draw/gameArt";
import { useTranslation } from "react-i18next";

type GameWindowModule = typeof import("./GameWindow");

// Below this, the loading indicator cannot be read: it goes by like a flash.
const LOADER_MINIMUM_MS = 500;
// The first frames of the game are the slowest: they go by under the loading indicator.
const WARM_UP_FRAMES = 15;

interface LazyGameWindowProps {
  sessionCode?: string;
  onClose: () => void;
}

/**
 * The game window, whose code is only loaded when it opens. A loading indicator covers it until
 * all that the game shows at its start is ready.
 */
export const LazyGameWindow: React.FC<LazyGameWindowProps> = (props) => {
  const [gameWindowModule, setGameWindowModule] = useState<GameWindowModule>();
  const [isReady, setIsReady] = useState(false);
  const artRef = useRef<GameArt | null>(null);
  const loadingWindowRef = useRef<HTMLDivElement>(null);
  // In the place the game will take.
  const warmUpCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const closing = new AbortController();
    const loaderMinimumElapsed = new Promise((resolve) => setTimeout(resolve, LOADER_MINIMUM_MS));

    const prepareThenShow = async () => {
      const warmUpCanvas = warmUpCanvasRef.current!;
      // The preparation keeps the browser busy: it only starts once the loading indicator is shown.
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

  // The focus goes to the window during loading, and returns where it was on close.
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

/** Resolves after this number of browser frames. */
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
      {/* Under the loading indicator: the prepared drawings are placed there. */}
      <canvas ref={warmUpCanvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    </GameWindowFrame>
  );
};
