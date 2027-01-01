import { Ctx, drawShape, PALETTE } from "./pen";

// La part de la longueur que prend l'entaille entre les deux dents.
const NOTCH_SHARE = 0.2;
// L'écart d'une pointe à l'axe, en part de la demi-largeur de la fourchette.
const TIP_OFFSET_SHARE = 0.62;

interface FryForkSize {
  length: number;
  width: number;
}

/**
 * Le contour d'une fourchette à frites en bois, à plat, les pointes vers la droite et centrée sur le point (0, 0) : deux
 * dents courtes, une entaille en V et un manche pincé au milieu, au bout arrondi. En chemin SVG, pour le canvas comme
 * pour la page.
 */
export const fryForkPath = ({ length, width }: FryForkSize): string => {
  const tip = length / 2;
  const handleEnd = -length / 2;
  const notch = tip - length * NOTCH_SHARE;
  const halfWidth = width / 2;
  const tipOffset = halfWidth * TIP_OFFSET_SHARE;
  // La fourchette prend toute sa largeur juste derrière l'entaille, puis de nouveau au bout du manche.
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
