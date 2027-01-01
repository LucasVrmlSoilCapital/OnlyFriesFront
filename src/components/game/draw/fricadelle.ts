import { Ctx, drawShape, PALETTE, roundedBox, strokeShape } from "./pen";

// Dans les unités d'un personnage, comme la main qui la tient.
const HALF_LENGTH = 58;
const HALF_THICKNESS = 20;
// Les marques du gril, en travers.
const GRILL_MARKS = "M-30 -15L-18 13M-4 -17L8 15M22 -15L34 13";

/** La fricadelle, couchée à l'horizontale et centrée sur le point (0, 0). */
export const drawFricadelle = (ctx: Ctx) => {
  drawShape(ctx, roundedBox(-HALF_LENGTH, -HALF_THICKNESS, 2 * HALF_LENGTH, 2 * HALF_THICKNESS, HALF_THICKNESS), PALETTE.meat);
  strokeShape(ctx, new Path2D(GRILL_MARKS), 7);
  strokeShape(ctx, new Path2D("M-36 -10Q0 -16 34 -10"), 6, PALETTE.wood);
};
