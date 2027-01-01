import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { GameState, isAwaitingUpgrade, UpgradeKind } from "../game";
import { createClock } from "../components/game/clock";
import { Controls, createControls, gameKeyOf } from "../components/game/controls";
import { drawScene, FrameView } from "../components/game/draw/drawScene";
import { createGameArt, drawingScaleIn, fitsPixelRatio, GameArt, pixelRatioOf, SCENERY_FONT } from "../components/game/draw/gameArt";
import { GameStats, statsOf } from "../components/game/stats";
import { VIEW } from "../components/game/projection";
import { advanceIdleScene, advanceSceneWithControls, createScene, Scene, SceneEvent } from "../components/game/scene";

// Time to see the mascot fall before the end screen.
const TICKS_BEFORE_END_SCREEN = 110;

interface GameLoopOptions {
  isStarted: boolean;
  isEndScreenShown: boolean;
  onEvents: (events: SceneEvent[]) => void;
  onPauseChange: (isPaused: boolean) => void;
  onStats: (stats: GameStats) => void;
  onGameOver: (score: number) => void;
  /** The scenery and the drawings kept from one game to the next. Without `artRef`, the stage has its own. */
  artRef?: React.RefObject<GameArt | null>;
}

/** Runs the game and draws it in the canvas, at the pace of the screen. */
export const useGameLoop = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  seed: number,
  options: GameLoopOptions,
) => {
  const [isPaused, setIsPaused] = useState(false);
  const [controls] = useState(createControls);
  // The game while it waits for the choice of an upgrade, `null` otherwise.
  const [gameAtChoice, setGameAtChoice] = useState<GameState | null>(null);
  const ownArtRef = useRef<GameArt | null>(null);
  const artRef = options.artRef ?? ownArtRef;
  // The loop reads these values at each frame without restarting when they change.
  const latest = useRef({ ...options, isPaused });
  latest.current = { ...options, isPaused };

  const pause = useCallback(() => {
    const { isStarted, isEndScreenShown } = latest.current;
    // On the end screen, there is no game left to pause.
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

  // A layout effect: the browser waits for the first frame of the game to show the canvas.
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

// The clicked button disappears: the window takes the focus back, for Escape.
const focusGameWindow = (canvasRef: React.RefObject<HTMLCanvasElement | null>) =>
  canvasRef.current?.closest<HTMLElement>("[role=dialog]")?.focus();

/** Returns what draws one frame in the canvas, at the size it has on screen. */
const prepareView = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, artRef: React.RefObject<GameArt | null>) => {
  /** Returns the scenery and the kept drawings that fit the asked pixel ratio: those of `artRef`, or new ones, which replace them there. */
  const keepArtFor = (neededPixelRatio: number): GameArt => {
    const kept = artRef.current;
    const art = kept && fitsPixelRatio(kept, neededPixelRatio) ? kept : createGameArt(neededPixelRatio);
    artRef.current = art;

    return art;
  };

  const resizeCanvasTo = (pixelRatio: number) => {
    const width = Math.round(VIEW.width * pixelRatio);
    const height = Math.round(VIEW.height * pixelRatio);
    // Giving a canvas its size empties it, even when the size does not change.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };

  /** Sets the canvas to the pixel ratio of the scenery and kept drawings that fit the room of the canvas on screen, and returns them. */
  const fitCanvasToScreen = (): GameArt => {
    const art = keepArtFor(pixelRatioOf(canvas));
    resizeCanvasTo(art.pixelRatio);

    return art;
  };

  fitCanvasToScreen();
  // The texts of the scenery wait for the project's font. When it is already there, the scenery is not drawn again.
  if (!document.fonts.check(SCENERY_FONT)) {
    document.fonts.load(SCENERY_FONT).then(() => {
      artRef.current = null;
      fitCanvasToScreen();
    });
  }

  return {
    draw: (scene: Scene, aim: Omit<FrameView, "backdrop" | "spriteCache">) => {
      // The window may have changed size since the previous frame.
      const { pixelRatio, backdrop, spriteCache } = fitCanvasToScreen();

      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawScene(ctx, scene, { backdrop, spriteCache, ...aim });
    },
  };
};

/** Reports the figures of the game when they change, and its end only once. */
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

/** Listens to the keyboard, the mouse and the loss of focus. Returns what stops the listening. */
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

    // The page behind does not scroll, and the space bar presses no button.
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

    // A margin may remain on two sides of the drawing.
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
