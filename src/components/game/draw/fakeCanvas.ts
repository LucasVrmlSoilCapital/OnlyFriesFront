import { VIEW } from "../projection";
import { Ctx } from "./pen";

export interface FakeContext {
  ctx: Ctx;
  /** Everything the canvas shows: each stroke painted since the last clear. */
  picture: () => string[];
  /** Like the browser when it loses the content of a canvas. */
  losePicture: () => void;
}

/** A fake canvas that records what is painted on it, for tests: jsdom does not draw. */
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
    // An empty canvas paints nothing.
    drawImage: (source: HTMLCanvasElement, ...place: number[]) => {
      const sourcePicture = pictureOf(source);
      if (sourcePicture.length > 0) {
        paint("drawImage", ...place);
        // What the laid image shows is visible too.
        marks.push(...sourcePicture);
      }
    },
    // A partial or shifted clear leaves part of the image: it does not count.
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

/** Gives each canvas on the page its fake context, and jsdom the `Path2D` it lacks. */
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

  // The shape of a path can be read in the image: its SVG drawing and its ellipses.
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
