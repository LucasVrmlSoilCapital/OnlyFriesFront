import { Ctx } from "./pen";

/** The area of an image around its anchor point, in CSS pixels, so without counting the screen density. */
export interface SpriteBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface KeptDrawing {
  /** Two drawings with the same key are identical. */
  key: string;
  /** Drawings of one group look alike enough to replace each other for a moment. They all have the same box. */
  standInGroup?: string;
  box: SpriteBox;
  /** Draws with the anchor point at (0, 0). */
  paint: (ctx: Ctx) => void;
}

export interface SpritePlace {
  x: number;
  y: number;
  isMirrored: boolean;
  /** Enlarges or shrinks the image around its anchor point, without redrawing it. */
  stretch?: number;
}

export interface SpriteCache {
  /** To call at the start of each game frame: the draw count restarts from zero. */
  startFrame: () => void;
  draw: (ctx: Ctx, drawing: KeptDrawing, place: SpritePlace) => void;
}

// After this many draws in a frame, a drawing of the same group stands in for a new one, if there is one.
const PAINTS_BEFORE_STAND_INS = 2;
// 128 MB at most: enough to keep the poses of all kinds of vegetables on a dense screen.
export const PIXEL_BUDGET = 32_000_000;

/** The number of pixels taken by the kept image of a drawing of this area. */
export const pixelCountOf = (box: SpriteBox, pixelRatio: number): number => {
  const { width, height } = imageOf(box, pixelRatio);

  return width * height;
};

/**
 * Keeps each drawing already made, at the screen density, for the next frames: pasting it again costs far less
 * than redrawing it.
 */
export const createSpriteCache = (pixelRatio: number, pixelBudget = PIXEL_BUDGET): SpriteCache => {
  // In order of last use: the first is the oldest.
  const canvases = new Map<string, HTMLCanvasElement>();
  let pixelCount = 0;
  let framePaintCount = 0;
  const lastShownKeyByGroup = new Map<string, string>();

  const remove = (key: string) => {
    const canvas = canvases.get(key);
    if (canvas) {
      pixelCount -= canvas.width * canvas.height;
      canvases.delete(key);
    }
  };

  const paintCanvas = ({ key, box, paint }: KeptDrawing): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    const { anchor, width, height } = imageOf(box, pixelRatio);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, anchor.x, anchor.y);
      paint(ctx);
      // When the browser loses the drawing, it gives back an empty canvas: the image must be redone.
      canvas.addEventListener("contextrestored", () => remove(key));
    }

    return canvas;
  };

  const canvasOf = (drawing: KeptDrawing): HTMLCanvasElement => {
    const key = standInKeyOf(drawing) ?? drawing.key;
    const kept = canvases.get(key);
    const canvas = kept ?? paintCanvas(drawing);
    if (!kept) {
      framePaintCount += 1;
      pixelCount += canvas.width * canvas.height;
    }
    canvases.delete(key);
    canvases.set(key, canvas);
    if (drawing.standInGroup !== undefined) {
      lastShownKeyByGroup.set(drawing.standInGroup, key);
    }

    while (pixelCount > pixelBudget) {
      const [oldestKey] = canvases.keys();
      remove(oldestKey);
    }

    return canvas;
  };

  // The key of the drawing to show instead of a new one, when there is no time left to draw it.
  const standInKeyOf = ({ key, standInGroup }: KeptDrawing): string | undefined => {
    if (canvases.has(key) || standInGroup === undefined || framePaintCount < PAINTS_BEFORE_STAND_INS) {
      return undefined;
    }

    const lastShownKey = lastShownKeyByGroup.get(standInGroup);

    return lastShownKey !== undefined && canvases.has(lastShownKey) ? lastShownKey : undefined;
  };

  return {
    startFrame: () => {
      framePaintCount = 0;
    },
    draw: (ctx, drawing, { x, y, isMirrored, stretch = 1 }) => {
      const canvas = canvasOf(drawing);
      const { a, d, e, f } = ctx.getTransform();

      ctx.save();
      // On a whole screen pixel: between two pixels, the browser would smooth the image.
      ctx.setTransform(isMirrored ? -stretch : stretch, 0, 0, stretch, Math.round(a * x + e), Math.round(d * y + f));
      const { anchor } = imageOf(drawing.box, pixelRatio);
      ctx.drawImage(canvas, -anchor.x, -anchor.y);
      ctx.restore();
    },
  };
};

// The size of a drawing's image and, on it, the anchor point, on a whole pixel.
const imageOf = ({ left, right, top, bottom }: SpriteBox, pixelRatio: number) => {
  const anchor = { x: Math.ceil(-left * pixelRatio), y: Math.ceil(-top * pixelRatio) };

  return { anchor, width: anchor.x + Math.ceil(right * pixelRatio), height: anchor.y + Math.ceil(bottom * pixelRatio) };
};
