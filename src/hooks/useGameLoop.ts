import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GameState, isAwaitingUpgrade, UpgradeKind } from "../game";
import { createClock } from "../components/game/clock";
import { Controls, createControls, gameKeyOf } from "../components/game/controls";
import { drawScene, FrameView } from "../components/game/draw/drawScene";
import { createGameArt, fitsPixelRatio, GameArt } from "../components/game/draw/gameArt";
import { GameStats, statsOf } from "../components/game/stats";
import { VIEW } from "../components/game/projection";
import { advanceIdleScene, advanceSceneWithControls, createScene, Scene, SceneEvent } from "../components/game/scene";

// Le temps de voir la mascotte tomber avant l'écran de fin.
const TICKS_BEFORE_END_SCREEN = 110;
// Au-delà, le dessin coûte cher sans gain visible.
const HIGHEST_PIXEL_RATIO = 2;
const SCENERY_FONT = '20px "Lilita One"';

interface GameLoopOptions {
  isStarted: boolean;
  isEndScreenShown: boolean;
  onEvents: (events: SceneEvent[]) => void;
  onPauseChange: (isPaused: boolean) => void;
  onStats: (stats: GameStats) => void;
  onGameOver: (score: number) => void;
  /** Le décor et les dessins gardés d'une partie à l'autre. Sans elle, la scène a les siens. */
  artRef?: React.RefObject<GameArt | null>;
}

/** Fait tourner la partie et la dessine dans le canvas, au rythme de l'écran. */
export const useGameLoop = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  seed: number,
  options: GameLoopOptions,
) => {
  const [isPaused, setIsPaused] = useState(false);
  const [controls] = useState(createControls);
  // La partie tant qu'elle attend le choix d'une amélioration, `null` sinon.
  const [gameAtChoice, setGameAtChoice] = useState<GameState | null>(null);
  const ownArtRef = useRef<GameArt | null>(null);
  const artRef = options.artRef ?? ownArtRef;
  // La boucle lit ces valeurs à chaque image sans redémarrer quand elles changent.
  const latest = useRef({ ...options, isPaused });
  latest.current = { ...options, isPaused };

  const pause = useCallback(() => {
    const { isStarted, isEndScreenShown } = latest.current;
    // Sur l'écran de fin, il n'y a plus de partie à mettre en pause.
    if (isStarted && !isEndScreenShown) {
      controls.releaseAll();
      setIsPaused(true);
    }
  }, [controls]);

  const resume = useCallback(() => {
    setIsPaused(false);
    focusGameWindow(canvasRef);
  }, [canvasRef]);

  const chooseUpgrade = useCallback(
    (kind: UpgradeKind) => {
      controls.chooseUpgrade(kind);
      focusGameWindow(canvasRef);
    },
    [canvasRef, controls],
  );

  const togglePause = useCallback(() => {
    if (latest.current.isPaused) {
      resume();
    } else {
      pause();
    }
  }, [pause, resume]);

  // Un effet de mise en page : le navigateur attend la première image du jeu pour montrer le canvas.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    const view = prepareView(canvas, ctx, artRef);
    const clock = createClock();
    const report = createReporter();
    let scene = createScene(seed);
    let frameRequest = 0;

    const drawCurrentScene = () => {
      const isPlaying = latest.current.isStarted && !scene.game.isOver;
      view.draw(scene, { cursor: controls.cursor(), isAutoShootingOn: controls.isAutoShootingOn(), showsCrosshair: isPlaying });
    };

    const playFrame = (now: number) => {
      const { isStarted, isPaused: isStopped, onStats, onGameOver, onEvents } = latest.current;
      if (isStopped) {
        clock.pause();
      } else {
        scene = playTicks(scene, clock.ticksAt(now), { isStarted, controls, onEvents });
      }

      drawCurrentScene();
      report(scene, controls.isAutoShootingOn(), { onStats, onGameOver });
      setGameAtChoice(isAwaitingUpgrade(scene.game) ? scene.game : null);
      frameRequest = requestAnimationFrame(playFrame);
    };

    drawCurrentScene();
    frameRequest = requestAnimationFrame(playFrame);

    return () => cancelAnimationFrame(frameRequest);
  }, [canvasRef, seed, controls, artRef]);

  useEffect(() => latest.current.onPauseChange(isPaused), [isPaused]);

  useEffect(
    () => listenToPlayer(canvasRef, controls, () => latest.current.isStarted && !latest.current.isPaused, { pause, togglePause }),
    [canvasRef, controls, pause, togglePause],
  );

  return { isPaused, resume, gameAtChoice, chooseUpgrade };
};

// Le bouton cliqué disparaît : la fenêtre reprend le focus, pour Échap.
const focusGameWindow = (canvasRef: React.RefObject<HTMLCanvasElement | null>) =>
  canvasRef.current?.closest<HTMLElement>("[role=dialog]")?.focus();

/** Renvoie de quoi dessiner une image dans le canvas, à la taille qu'il a à l'écran. */
const prepareView = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, artRef: React.RefObject<GameArt | null>) => {
  /** Le dessin d'avance qui convient à la densité demandée, avec un canvas à la même densité. */
  const artFor = (neededPixelRatio: number): GameArt => {
    const kept = artRef.current;
    const art = kept && fitsPixelRatio(kept, neededPixelRatio) ? kept : createGameArt(neededPixelRatio);
    artRef.current = art;
    const width = Math.round(VIEW.width * art.pixelRatio);
    const height = Math.round(VIEW.height * art.pixelRatio);
    // Donner sa taille à un canvas le vide, même quand elle ne change pas.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    return art;
  };

  artFor(pixelRatioOf(canvas));
  // Les textes du décor attendent la police du projet. Quand elle est déjà là, le décor n'est pas refait.
  if (!document.fonts.check(SCENERY_FONT)) {
    document.fonts.load(SCENERY_FONT).then(() => {
      artRef.current = null;
      artFor(pixelRatioOf(canvas));
    });
  }

  return {
    draw: (scene: Scene, aim: Omit<FrameView, "backdrop" | "spriteCache">) => {
      // La fenêtre peut avoir changé de taille depuis l'image précédente.
      const { pixelRatio, backdrop, spriteCache } = artFor(pixelRatioOf(canvas));

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawScene(ctx, scene, { backdrop, spriteCache, ...aim });
    },
  };
};

/** Le nombre de pixels du canvas pour un pixel du dessin : autant que l'écran en montre, jusqu'à HIGHEST_PIXEL_RATIO. */
const pixelRatioOf = (canvas: HTMLCanvasElement): number => {
  // Un canvas pas encore mis en page n'a pas de taille : il garde celle du dessin.
  const shownScale = drawingScaleIn(canvas.getBoundingClientRect()) || 1;

  return Math.min(shownScale * (window.devicePixelRatio || 1), HIGHEST_PIXEL_RATIO);
};

/** L'échelle du dessin dans le canvas : il y garde ses proportions. */
const drawingScaleIn = ({ width, height }: DOMRect): number => Math.min(width / VIEW.width, height / VIEW.height);

/** Signale les chiffres de la partie quand ils changent, et une seule fois sa fin. */
const createReporter = () => {
  let previousStats = "";
  let hasReportedEnd = false;

  return (scene: Scene, isAutoShootingOn: boolean, { onStats, onGameOver }: Pick<GameLoopOptions, "onStats" | "onGameOver">) => {
    const stats = statsOf(scene.game, isAutoShootingOn);
    if (JSON.stringify(stats) !== previousStats) {
      previousStats = JSON.stringify(stats);
      onStats(stats);
    }
    if (!hasReportedEnd && scene.mascot.ticksSinceOver >= TICKS_BEFORE_END_SCREEN) {
      hasReportedEnd = true;
      onGameOver(scene.game.cholesterolScore);
    }
  };
};

type TickSetting = Pick<GameLoopOptions, "isStarted" | "onEvents"> & { controls: Controls };

const playTicks = (start: Scene, ticks: number, { isStarted, controls, onEvents }: TickSetting): Scene => {
  let scene = start;
  for (let tick = 0; tick < ticks; tick++) {
    if (!isStarted) {
      scene = advanceIdleScene(scene);
      continue;
    }

    scene = advanceSceneWithControls(scene, controls);
    onEvents(scene.events);
  }

  return scene;
};

/** Branche le clavier, la souris et la perte du focus. Renvoie de quoi tout débrancher. */
const listenToPlayer = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  controls: Controls,
  isPlaying: () => boolean,
  { pause, togglePause }: { pause: () => void; togglePause: () => void },
) => {
  const onPauseKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.repeat) {
      togglePause();
    }
  };

  const onKey = (event: KeyboardEvent) => {
    const gameKey = gameKeyOf(event);
    if (!isPlaying() || !gameKey) {
      return;
    }

    // La page derrière ne défile pas, et la barre d'espace ne presse aucun bouton.
    event.preventDefault();
    if (event.type === "keydown") {
      controls.pressKey(gameKey);
    } else {
      controls.releaseKey(gameKey);
    }
  };

  const aimAt = (event: MouseEvent) => {
    const bounds = canvasRef.current?.getBoundingClientRect();
    if (!bounds) {
      return;
    }

    // Il peut rester une marge sur deux côtés du dessin.
    const scale = drawingScaleIn(bounds);
    const left = bounds.left + (bounds.width - VIEW.width * scale) / 2;
    const top = bounds.top + (bounds.height - VIEW.height * scale) / 2;
    controls.aimAt({ x: (event.clientX - left) / scale, y: (event.clientY - top) / scale });
  };

  const onMouseDown = (event: MouseEvent) => {
    if (!isPlaying() || event.target !== canvasRef.current) {
      return;
    }

    event.preventDefault();
    aimAt(event);
    if (event.button === 0) {
      controls.pressTrigger();
    } else if (event.button === 2) {
      controls.pressThrow();
    }
  };

  const onMouseUp = (event: MouseEvent) => {
    if (event.button === 0) {
      controls.releaseTrigger();
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      pause();
    }
  };

  window.addEventListener("keydown", onPauseKey);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("mousemove", aimAt);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    window.removeEventListener("keydown", onPauseKey);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
    window.removeEventListener("mousemove", aimAt);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("blur", pause);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
};
