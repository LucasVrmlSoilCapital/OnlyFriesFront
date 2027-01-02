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
  /** Les dessins d'un même groupe se ressemblent assez pour se remplacer un instant. Ils ont tous la même boîte. */
  standInGroup?: string;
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
  /** À appeler au début de chaque image du jeu : le compte des tracés repart de zéro. */
  startFrame: () => void;
  draw: (ctx: Ctx, drawing: KeptDrawing, place: SpritePlace) => void;
}

// Après ce nombre de tracés dans une image, un dessin du même groupe tient la place d'un nouveau, s'il y en a un.
const PAINTS_BEFORE_STAND_INS = 2;
// 128 Mo au plus : de quoi garder les poses de toutes les sortes de légumes sur un écran dense.
export const PIXEL_BUDGET = 32_000_000;

/** Le nombre de pixels qu'occupe l'image gardée d'un dessin de cette place. */
export const pixelCountOf = (box: SpriteBox, pixelRatio: number): number => {
  const { width, height } = imageOf(box, pixelRatio);

  return width * height;
};

/**
 * Garde chaque dessin déjà tracé, à la densité de l'écran, pour les images suivantes : le recoller coûte bien moins
 * que le retracer.
 */
export const createSpriteCache = (pixelRatio: number, pixelBudget = PIXEL_BUDGET): SpriteCache => {
  // Dans l'ordre du dernier usage : la première est la plus ancienne.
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
      // Quand le navigateur perd le dessin, il rend le canvas vide : l'image est à refaire.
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

  // La clé du dessin à montrer à la place d'un nouveau, quand il n'y a plus le temps de le tracer.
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
      // Sur un pixel entier de l'écran : entre deux pixels, le navigateur lisserait l'image.
      ctx.setTransform(isMirrored ? -stretch : stretch, 0, 0, stretch, Math.round(a * x + e), Math.round(d * y + f));
      const { anchor } = imageOf(drawing.box, pixelRatio);
      ctx.drawImage(canvas, -anchor.x, -anchor.y);
      ctx.restore();
    },
  };
};

// La taille de l'image d'un dessin et, sur elle, le point d'ancrage, sur un pixel entier.
const imageOf = ({ left, right, top, bottom }: SpriteBox, pixelRatio: number) => {
  const anchor = { x: Math.ceil(-left * pixelRatio), y: Math.ceil(-top * pixelRatio) };

  return { anchor, width: anchor.x + Math.ceil(right * pixelRatio), height: anchor.y + Math.ceil(bottom * pixelRatio) };
};
