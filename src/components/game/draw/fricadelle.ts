import { Ctx, drawShape, PALETTE, roundedBox, strokeShape } from "./pen";

// In a character's units, like the hand holding it.
const HALF_LENGTH = 58;
const HALF_THICKNESS = 20;
// The grill marks, across.
const GRILL_MARKS = "M-30 -15L-18 13M-4 -17L8 15M22 -15L34 13";

/** The Fricadelle, lying flat and centered on the point (0, 0). */
export const drawFricadelle = (ctx: Ctx) => {
  drawShape(ctx, roundedBox(-HALF_LENGTH, -HALF_THICKNESS, 2 * HALF_LENGTH, 2 * HALF_THICKNESS, HALF_THICKNESS), PALETTE.meat);
  strokeShape(ctx, new Path2D(GRILL_MARKS), 7);
  strokeShape(ctx, new Path2D("M-36 -10Q0 -16 34 -10"), 6, PALETTE.wood);
};
