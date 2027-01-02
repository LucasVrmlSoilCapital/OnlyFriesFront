import { createBackdrop } from "./drawScene";
import { createSpriteCache, SpriteCache } from "./spriteCache";

// En deçà, le dessin a bien plus de pixels que l'écran n'en montre : le refaire libère de la mémoire.
const LOWEST_SHOWN_SHARE = 0.8;

/** Ce qui est dessiné d'avance à une densité de pixels : le décor fixe et les dessins gardés. */
export interface GameArt {
  pixelRatio: number;
  backdrop: HTMLCanvasElement;
  spriteCache: SpriteCache;
}

export const createGameArt = (pixelRatio: number): GameArt => ({
  pixelRatio,
  backdrop: createBackdrop(pixelRatio),
  spriteCache: createSpriteCache(pixelRatio),
});

/**
 * Dit si ce qui est dessiné reste bon pour la densité que l'écran demande. Un peu trop de pixels ne se voit pas :
 * refaire le dessin figerait la partie.
 */
export const fitsPixelRatio = ({ pixelRatio }: GameArt, neededPixelRatio: number): boolean =>
  neededPixelRatio <= pixelRatio && neededPixelRatio >= pixelRatio * LOWEST_SHOWN_SHARE;
