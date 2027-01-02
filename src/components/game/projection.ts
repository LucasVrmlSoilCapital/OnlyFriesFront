import { Point } from "../../game";

/** The size of the drawing, in pixels before scaling to the window. */
export const VIEW = { width: 1400, height: 815 };

/** One drawing pixel for one map unit, along the horizontal axis. */
export const ISO_SCALE = 0.66;

/** The height at which shots fly: that of the sauce pot. */
export const SHOT_HEIGHT = 34;

// The map drawing has its origin at corner (0, 0): the top of the diamond. The camera says which part of it is on screen.

/** The drawing point of a map point, `height` pixels above the ground. */
export const toView = ({ x, y }: Point, height = 0): Point => ({
  x: (x - y) * ISO_SCALE,
  y: ((x + y) * ISO_SCALE) / 2 - height,
});

/** The map point seen at this drawing point, `height` pixels above the ground. */
export const toMap = ({ x, y }: Point, height = 0): Point => {
  const difference = x / ISO_SCALE;
  const sum = ((y + height) / ISO_SCALE) * 2;

  return { x: (sum + difference) / 2, y: (sum - difference) / 2 };
};
