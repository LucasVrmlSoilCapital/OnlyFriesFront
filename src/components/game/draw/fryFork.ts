import { Ctx, drawShape, PALETTE } from "./pen";

// The share of the length taken by the notch between the two prongs.
const NOTCH_SHARE = 0.2;
// The gap from a tip to the axis, as a share of the fork's half width.
const TIP_OFFSET_SHARE = 0.62;

interface FryForkSize {
  length: number;
  width: number;
}

/**
 * The outline of a wooden fry fork, flat, tips to the right and centered on the point (0, 0): two
 * short prongs, a V notch and a handle pinched in the middle, with a rounded end. As an SVG path, for the canvas
 * and for the page.
 */
export const fryForkPath = ({ length, width }: FryForkSize): string => {
  const tip = length / 2;
  const handleEnd = -length / 2;
  const notch = tip - length * NOTCH_SHARE;
  const halfWidth = width / 2;
  const tipOffset = halfWidth * TIP_OFFSET_SHARE;
  // The fork takes its full width just behind the notch, then again at the end of the handle.
  const shoulder = { x: notch - length * 0.04, controlX: notch + length * 0.05 };
  const waist = { x: length * 0.07, halfWidth: halfWidth * 0.56 };
  const roundingStart = handleEnd + halfWidth;

  return [
    `M${tip} ${-tipOffset}L${notch} 0L${tip} ${tipOffset}Q${shoulder.controlX} ${halfWidth} ${shoulder.x} ${halfWidth}`,
    `Q${waist.x} ${waist.halfWidth} ${roundingStart} ${halfWidth}`,
    `Q${handleEnd} ${halfWidth} ${handleEnd} 0Q${handleEnd} ${-halfWidth} ${roundingStart} ${-halfWidth}`,
    `Q${waist.x} ${-waist.halfWidth} ${shoulder.x} ${-halfWidth}Q${shoulder.controlX} ${-halfWidth} ${tip} ${-tipOffset}Z`,
  ].join("");
};

export const drawFryFork = (ctx: Ctx, size: FryForkSize, outlineWidth: number) => {
  drawShape(ctx, new Path2D(fryForkPath(size)), PALETTE.paleWood, outlineWidth);
};
