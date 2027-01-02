import { VIEW } from "../projection";
import { runInSlices } from "../runInSlices";
import { createBackdrop, startBackdrop } from "./drawScene";
import { drawingsToPaintAhead } from "./keptDrawings";
import { createSpriteCache, KeptDrawing, PIXEL_BUDGET, pixelCountOf, SpriteCache } from "./spriteCache";
import { getLanguage, Language } from "../../../i18n";

/** The font of the texts drawn on the scenery. */
export const SCENERY_FONT = '20px "Lilita One"';
// Beyond this, drawing costs a lot with no visible gain.
const HIGHEST_PIXEL_RATIO = 2;
// Below this, the drawing has far more pixels than the screen shows: redoing it frees memory.
const LOWEST_SHOWN_SHARE = 0.8;

/** What is drawn ahead of time at a pixel density: the fixed scenery and the kept drawings. */
export interface GameArt {
  pixelRatio: number;
  /** The language its texts are written in. */
  language: Language;
  backdrop: HTMLCanvasElement;
  spriteCache: SpriteCache;
}

export const createGameArt = (pixelRatio: number): GameArt => ({
  pixelRatio,
  language: getLanguage(),
  backdrop: createBackdrop(pixelRatio),
  spriteCache: createSpriteCache(pixelRatio),
});

/**
 * Whether what is drawn can still be shown: its texts are in the language shown, and it is good for the pixel ratio
 * the screen asks for. A few pixels too many do not show, and drawing again would freeze the game.
 */
export const isStillUsable = ({ pixelRatio, language }: GameArt, neededPixelRatio: number): boolean =>
  language === getLanguage() && neededPixelRatio <= pixelRatio && neededPixelRatio >= pixelRatio * LOWEST_SHOWN_SHARE;

/** The pixel density a canvas at this spot asks for: as much as the screen shows, up to HIGHEST_PIXEL_RATIO. */
export const pixelRatioOf = (canvas: Element): number => {
  // A canvas not laid out yet has no size: it keeps the drawing's.
  const shownScale = drawingScaleIn(canvas.getBoundingClientRect()) || 1;

  return Math.min(shownScale * (window.devicePixelRatio || 1), HIGHEST_PIXEL_RATIO);
};

/** The scale of the drawing in the canvas: it keeps its proportions there. */
export const drawingScaleIn = ({ width, height }: DOMRect): number => Math.min(width / VIEW.width, height / VIEW.height);

/**
 * Like `createGameArt`, but in slices, and each kept drawing is drawn ahead of time. `warmUpCanvas` is
 * a canvas of the page, where the game will be. `signal` stops the preparation, whose result is then useless.
 */
export const prepareGameArt = async (warmUpCanvas: HTMLCanvasElement, signal: AbortSignal): Promise<GameArt> => {
  // The signs wait for the project font. Without it, the game opens anyway.
  await document.fonts?.load(SCENERY_FONT).catch(() => []);

  const pixelRatio = pixelRatioOf(warmUpCanvas);
  const language = getLanguage();
  const backdrop = startBackdrop(pixelRatio);
  const spriteCache = createSpriteCache(pixelRatio);
  // Drawings are laid on a canvas of the page: the graphics card then draws them over the frames, and not
  // all at once on the first frame of the game.
  const ctx = warmUpCanvas.getContext("2d");
  const spriteSteps = ctx
    ? drawingsWithRoom(pixelRatio).map((drawing) => () => {
        spriteCache.startFrame();
        spriteCache.draw(ctx, drawing, { x: 0, y: 0, isMirrored: false });
      })
    : [];
  await runInSlices([...backdrop.steps, ...spriteSteps], signal);

  return { pixelRatio, language, backdrop: backdrop.canvas, spriteCache };
};

// The first drawings to make that fit together in the kept drawings memory: one more would evict one
// already made.
const drawingsWithRoom = (pixelRatio: number): KeptDrawing[] => {
  const drawings: KeptDrawing[] = [];
  let pixelCount = 0;

  for (const drawing of drawingsToPaintAhead()) {
    pixelCount += pixelCountOf(drawing.box, pixelRatio);
    if (pixelCount > PIXEL_BUDGET) {
      break;
    }

    drawings.push(drawing);
  }

  return drawings;
};
