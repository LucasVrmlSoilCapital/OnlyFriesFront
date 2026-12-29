import { Arrow } from "../arrows";
import { Ctx, drawShape, ellipse, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { drawVegetable } from "./vegetables";

const BADGE_RADIUS = 22;
const BOSS_BADGE_RADIUS = 32;
// Les légumes dessinés ont à peu près la même taille ; le boss est bien plus grand.
const HEAD_SCALE = 0.32;
const BOSS_HEAD_SCALE = 0.25;
// Le petit pois est bien plus petit que les autres : sans grossissement, son médaillon paraît vide.
const PEA_HEAD_SCALE = 0.55;

/** Un médaillon avec la tête du légume, et une pointe tournée vers l'ennemi. */
export const drawArrow = (ctx: Ctx, { x, y, angle, kind, isBoss }: Arrow, frame: number) => {
  const radius = isBoss ? BOSS_BADGE_RADIUS + Math.sin(frame * 0.2) * 3 : BADGE_RADIUS;

  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(angle);
    },
    () => {
      const tip = polygon([{ x: radius + 16, y: 0 }, { x: radius - 3, y: -12 }, { x: radius - 3, y: 12 }]);
      drawShape(ctx, tip, isBoss ? PALETTE.gold : PALETTE.ketchup, 2.5);
    },
  );

  const badge = ellipse(x, y, radius);
  drawShape(ctx, badge, isBoss ? PALETTE.gold : PALETTE.paper, 2.5);
  // Le dessin du légume part de ses pieds, donc son origine est en bas du médaillon. L'échelle le réduit à la
  // taille du médaillon.
  const scale = headScaleOf(kind, isBoss);
  withTransform(
    ctx,
    () => {
      ctx.clip(badge);
      ctx.translate(x, y + radius * 0.8);
      ctx.scale(scale, scale);
    },
    () => drawVegetable(ctx, kind, { x: 0, y: 0, face: "angry", facing: 1, isWalking: false, isStuck: false, seed: 0, frame: 0, isSwollen: false, lostLayers: 0 }),
  );
  strokeShape(ctx, badge, isBoss ? 4 : 2.5);
};

const headScaleOf = (kind: Arrow["kind"], isBoss: boolean): number => {
  if (isBoss) {
    return BOSS_HEAD_SCALE;
  }

  return kind === "pea" ? PEA_HEAD_SCALE : HEAD_SCALE;
};
