import { Ctx } from "./pen";

/** La place d'une image autour de son point d'ancrage, en pixels CSS, donc sans compter la densité de l'écran. */
export interface SpriteBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface KeptDrawing {
  /** Deux dessins qui ont la même clé sont identiques. */
  key: string;
  box: SpriteBox;
  /** Dessine avec le point d'ancrage en (0, 0). */
  paint: (ctx: Ctx) => void;
}

export interface SpritePlace {
  x: number;
  y: number;
  isMirrored: boolean;
  /** Agrandit ou rétrécit l'image autour de son point d'ancrage, sans la retracer. */
  stretch?: number;
}

export interface SpriteCache {
  draw: (ctx: Ctx, drawing: KeptDrawing, place: SpritePlace) => void;
}

// 128 Mo au plus : de quoi garder les poses de toutes les sortes de légumes sur un écran dense.
const PIXEL_BUDGET = 32_000_000;

/**
 * Garde chaque dessin déjà tracé, à la densité de l'écran, pour les images suivantes : le recoller coûte bien moins
 * que le retracer.
 */
export const createSpriteCache = (pixelRatio: number, pixelBudget = PIXEL_BUDGET): SpriteCache => {
  // Dans l'ordre du dernier usage : la première est la plus ancienne.
  const canvases = new Map<string, HTMLCanvasElement>();
  let pixelCount = 0;

  const remove = (key: string) => {
    const canvas = canvases.get(key);
    if (canvas) {
      pixelCount -= canvas.width * canvas.height;
      canvases.delete(key);
    }
  };

  const paintCanvas = ({ key, box, paint }: KeptDrawing): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    const anchor = anchorOf(box);
    canvas.width = anchor.x + Math.ceil(box.right * pixelRatio);
    canvas.height = anchor.y + Math.ceil(box.bottom * pixelRatio);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, anchor.x, anchor.y);
      paint(ctx);
      // Quand le navigateur perd le dessin, il rend le canvas vide : l'image est à refaire.
      canvas.addEventListener("contextrestored", () => remove(key));
    }

    return canvas;
  };

  // Le point d'ancrage sur l'image, sur un pixel entier.
  const anchorOf = ({ left, top }: SpriteBox) => ({
    x: Math.ceil(-left * pixelRatio),
    y: Math.ceil(-top * pixelRatio),
  });

  const canvasOf = (drawing: KeptDrawing): HTMLCanvasElement => {
    const kept = canvases.get(drawing.key);
    const canvas = kept ?? paintCanvas(drawing);
    if (!kept) {
      pixelCount += canvas.width * canvas.height;
    }
    canvases.delete(drawing.key);
    canvases.set(drawing.key, canvas);

    while (pixelCount > pixelBudget) {
      remove(canvases.keys().next().value);
    }

    return canvas;
  };

  return {
    draw: (ctx, drawing, { x, y, isMirrored, stretch = 1 }) => {
      const canvas = canvasOf(drawing);
      const { a, d, e, f } = ctx.getTransform();

      ctx.save();
      // Sur un pixel entier de l'écran : entre deux pixels, le navigateur lisserait l'image.
      ctx.setTransform(isMirrored ? -stretch : stretch, 0, 0, stretch, Math.round(a * x + e), Math.round(d * y + f));
      const anchor = anchorOf(drawing.box);
      ctx.drawImage(canvas, -anchor.x, -anchor.y);
      ctx.restore();
    },
  };
};
