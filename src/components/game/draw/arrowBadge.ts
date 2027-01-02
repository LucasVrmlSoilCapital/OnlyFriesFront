import { ENEMIES, EnemyKind } from "../../../game";
import { Arrow } from "../arrows";
import { Ctx, drawShape, ellipse, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { KeptDrawing, SpriteCache } from "./spriteCache";
import { drawVegetable } from "./vegetables";

const BADGE_RADIUS = 22;
const BOSS_BADGE_RADIUS = 32;
// Les légumes dessinés ont à peu près la même taille ; le boss est bien plus grand.
const HEAD_SCALE = 0.32;
const BOSS_HEAD_SCALE = 0.25;
// Le petit pois est bien plus petit que les autres : sans grossissement, son médaillon paraît vide.
const PEA_HEAD_SCALE = 0.55;

// De combien de pixels le médaillon d'un boss bat, en plus et en moins.
const BOSS_BADGE_PULSE = 3;

// Le trait du médaillon déborde de son cercle, plus large pour un boss.
const BADGE_MARGIN = 3;

/** Un médaillon avec la tête du légume, et une pointe tournée vers l'ennemi. */
export const drawArrow = (ctx: Ctx, spriteCache: SpriteCache, { x, y, angle, kind, isBoss }: Arrow, frame: number) => {
  // En pixels entiers : un médaillon de boss, qui bat, n'a ainsi que quelques tailles à garder.
  const radius = isBoss ? Math.round(BOSS_BADGE_RADIUS + Math.sin(frame * 0.2) * BOSS_BADGE_PULSE) : BADGE_RADIUS;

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

  // Découper la tête du légume à chaque image coûte trop cher à la carte graphique quand les flèches sont nombreuses.
  spriteCache.draw(ctx, keptBadge({ kind, isBoss, radius }), { x, y, isMirrored: false });
};

const keptBadge = (badge: Pick<Arrow, "kind" | "isBoss"> & { radius: number }): KeptDrawing => {
  const reach = badge.radius + BADGE_MARGIN;
  const box = { left: -reach, right: reach, top: -reach, bottom: reach };

  return { key: `arrow ${badge.kind} ${badge.radius}`, box, paint: (ctx) => drawBadge(ctx, badge) };
};

/** Les médaillons de chaque légume, à toutes leurs tailles, pour les tracer d'avance. */
export const badgeDrawings = (): KeptDrawing[] =>
  (Object.keys(ENEMIES) as EnemyKind[]).flatMap((kind) => {
    const { isBoss } = ENEMIES[kind];
    const radii = isBoss
      ? Array.from({ length: 2 * BOSS_BADGE_PULSE + 1 }, (_, index) => BOSS_BADGE_RADIUS - BOSS_BADGE_PULSE + index)
      : [BADGE_RADIUS];

    return radii.map((radius) => keptBadge({ kind, isBoss, radius }));
  });

// Le centre du médaillon est en (0, 0).
const drawBadge = (ctx: Ctx, { kind, isBoss, radius }: Pick<Arrow, "kind" | "isBoss"> & { radius: number }) => {
  const badge = ellipse(0, 0, radius);
  drawShape(ctx, badge, isBoss ? PALETTE.gold : PALETTE.paper, 2.5);
  // Le dessin du légume part de ses pieds, donc son origine est en bas du médaillon. L'échelle le réduit à la
  // taille du médaillon.
  const scale = headScaleOf(kind, isBoss);
  withTransform(
    ctx,
    () => {
      ctx.clip(badge);
      ctx.translate(0, radius * 0.8);
      ctx.scale(scale, scale);
    },
    () => drawVegetable(ctx, kind, { x: 0, y: 0, face: "angry", facing: 1, isWalking: false, isStuck: false, seed: 0, frame: 0, isSwollen: false, lostLayers: 0, isThrowing: false }),
  );
  strokeShape(ctx, badge, isBoss ? 4 : 2.5);
};

const headScaleOf = (kind: Arrow["kind"], isBoss: boolean): number => {
  if (isBoss) {
    return BOSS_HEAD_SCALE;
  }

  return kind === "pea" ? PEA_HEAD_SCALE : HEAD_SCALE;
};
