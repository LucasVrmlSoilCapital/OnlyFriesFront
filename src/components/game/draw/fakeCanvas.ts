import { VIEW } from "../projection";
import { Ctx } from "./pen";

export interface FakeContext {
  ctx: Ctx;
  /** Tout ce que le canvas montre : chaque trait peint depuis le dernier effacement. */
  picture: () => string[];
  /** Comme le navigateur quand il perd le contenu d'un canvas. */
  losePicture: () => void;
}

/** Un canvas faux qui note ce qu'on y peint, pour les tests : jsdom ne dessine pas. */
export const createFakeContext = (pictureOf: (source: HTMLCanvasElement) => string[]): FakeContext => {
  const untransformed = { shift: { x: 0, y: 0 }, scale: { x: 1, y: 1 } };
  let marks: string[] = [];
  let transform = untransformed;
  const savedTransforms: (typeof untransformed)[] = [];
  const paint = (...mark: unknown[]) => {
    marks.push(JSON.stringify([...mark, transform]));
  };
  const ignore = () => {};

  const methods = {
    fill: (path: unknown) => paint("fill", path),
    stroke: (path: unknown) => paint("stroke", path),
    fillRect: (...box: number[]) => paint("fillRect", ...box),
    fillText: (text: string, x: number, y: number) => paint("fillText", text, x, y),
    strokeText: (text: string, x: number, y: number) => paint("strokeText", text, x, y),
    // Un canvas vide ne peint rien.
    drawImage: (source: HTMLCanvasElement, ...place: number[]) => {
      const sourcePicture = pictureOf(source);
      if (sourcePicture.length > 0) {
        paint("drawImage", ...place);
        // Ce que montre l'image posée se voit aussi.
        marks.push(...sourcePicture);
      }
    },
    // Un effacement partiel ou décalé laisse une partie de l'image : il ne compte pas.
    clearRect: (x: number, y: number, width: number, height: number) => {
      const coversView = x <= 0 && y <= 0 && x + width >= VIEW.width && y + height >= VIEW.height;
      const isShifted = transform.shift.x !== 0 || transform.shift.y !== 0;
      if (coversView && !isShifted) {
        marks = [];
      }
    },
    save: () => savedTransforms.push(transform),
    restore: () => {
      transform = savedTransforms.pop() ?? transform;
    },
    translate: (x: number, y: number) => {
      const { shift, scale } = transform;
      transform = { ...transform, shift: { x: shift.x + x * scale.x, y: shift.y + y * scale.y } };
    },
    scale: (x: number, y: number) => {
      transform = { ...transform, scale: { x: transform.scale.x * x, y: transform.scale.y * y } };
    },
    clip: ignore,
    rotate: ignore,
    transform: ignore,
    setTransform: (a: number, _b: number, _c: number, d: number, e: number, f: number) => {
      transform = { shift: { x: e, y: f }, scale: { x: a, y: d } };
    },
    getTransform: () => ({ a: transform.scale.x, d: transform.scale.y, e: transform.shift.x, f: transform.shift.y }),
    setLineDash: ignore,
  };

  return {
    ctx: methods as unknown as Ctx,
    picture: () => marks,
    losePicture: () => {
      marks = [];
      transform = untransformed;
    },
  };
};

/** Donne à chaque canvas de la page son faux contexte, et à jsdom le `Path2D` qui lui manque. */
export const installFakeCanvas = () => {
  const contexts = new Map<HTMLCanvasElement, FakeContext>();
  const contextOf = (canvas: HTMLCanvasElement): FakeContext => {
    const context = contexts.get(canvas) ?? createFakeContext((source) => contextOf(source).picture());
    contexts.set(canvas, context);

    return context;
  };

  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    return contextOf(this).ctx;
  } as unknown as HTMLCanvasElement["getContext"];

  // La forme d'un chemin se lit dans l'image : son dessin SVG et ses ellipses.
  window.Path2D = class {
    shapes: unknown[];
    constructor(svgPath?: string) {
      this.shapes = svgPath === undefined ? [] : [svgPath];
    }
    moveTo() {}
    lineTo() {}
    arc() {}
    arcTo() {}
    ellipse(...ellipse: unknown[]) {
      this.shapes.push(ellipse);
    }
    closePath() {}
  } as unknown as typeof Path2D;

  return { contextOf };
};
