import { VIEW } from "../projection";
import { runInSlices } from "../runInSlices";
import { createBackdrop, startBackdrop } from "./drawScene";
import { drawingsToPaintAhead } from "./keptDrawings";
import { createSpriteCache, KeptDrawing, PIXEL_BUDGET, pixelCountOf, SpriteCache } from "./spriteCache";
import { getLanguage, Language } from "../../../i18n";

/** La police des textes dessinés sur le décor. */
export const SCENERY_FONT = '20px "Lilita One"';
// Au-delà, le dessin coûte cher sans gain visible.
const HIGHEST_PIXEL_RATIO = 2;
// En deçà, le dessin a bien plus de pixels que l'écran n'en montre : le refaire libère de la mémoire.
const LOWEST_SHOWN_SHARE = 0.8;

/** Ce qui est dessiné d'avance à une densité de pixels : le décor fixe et les dessins gardés. */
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

/** La densité de pixels que demande un canvas à cette place : autant que l'écran en montre, jusqu'à HIGHEST_PIXEL_RATIO. */
export const pixelRatioOf = (canvas: Element): number => {
  // Un canvas pas encore mis en page n'a pas de taille : il garde celle du dessin.
  const shownScale = drawingScaleIn(canvas.getBoundingClientRect()) || 1;

  return Math.min(shownScale * (window.devicePixelRatio || 1), HIGHEST_PIXEL_RATIO);
};

/** L'échelle du dessin dans le canvas : il y garde ses proportions. */
export const drawingScaleIn = ({ width, height }: DOMRect): number => Math.min(width / VIEW.width, height / VIEW.height);

/**
 * Comme `createGameArt`, mais par tranches, et chaque dessin gardé est tracé d'avance. `warmUpCanvas` est
 * un canvas de la page, à la place que prendra le jeu. `signal` arrête la préparation, dont le résultat ne sert alors à rien.
 */
export const prepareGameArt = async (warmUpCanvas: HTMLCanvasElement, signal: AbortSignal): Promise<GameArt> => {
  // Les panneaux attendent la police du projet. Sans elle, le jeu s'ouvre quand même.
  await document.fonts?.load(SCENERY_FONT).catch(() => []);

  const pixelRatio = pixelRatioOf(warmUpCanvas);
  const language = getLanguage();
  const backdrop = startBackdrop(pixelRatio);
  const spriteCache = createSpriteCache(pixelRatio);
  // Les dessins sont posés sur un canvas de la page : la carte graphique les trace ainsi au fil des images, et non
  // tous d'un coup à la première image du jeu.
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

// Les premiers dessins à tracer qui tiennent ensemble dans la mémoire des dessins gardés : un de plus en chasserait un
// déjà tracé.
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
