import { ENEMIES, EnemyKind } from "../../../game";
import { Arrow } from "../arrows";
import { Ctx, drawShape, ellipse, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { KeptDrawing, SpriteCache } from "./spriteCache";
import { drawVegetable } from "./vegetables";

const BADGE_RADIUS = 22;
const BOSS_BADGE_RADIUS = 32;
// The drawn vegetables are about the same size; the boss is much bigger.
const HEAD_SCALE = 0.32;
const BOSS_HEAD_SCALE = 0.25;
// The pea is much smaller than the others: without enlarging it, its badge looks empty.
const PEA_HEAD_SCALE = 0.55;

// How many pixels a boss badge pulses, up and down.
const BOSS_BADGE_PULSE = 3;

// The badge outline spills past its circle, wider for a boss.
const BADGE_MARGIN = 3;

/** A badge with the vegetable's head, and a tip pointing at the enemy. */
export const drawArrow = (ctx: Ctx, spriteCache: SpriteCache, { x, y, angle, kind, isBoss }: Arrow, frame: number) => {
  // In whole pixels: a pulsing boss badge then has only a few sizes to keep.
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

  // Clipping the vegetable's head every frame costs the graphics card too much when there are many arrows.
  spriteCache.draw(ctx, keptBadge({ kind, isBoss, radius }), { x, y, isMirrored: false });
};

/** A vegetable's badges in all their sizes, to draw them ahead of time. */
export const badgeDrawings = (kind: EnemyKind): KeptDrawing[] => {
  const { isBoss } = ENEMIES[kind];
  const radii = isBoss
    ? Array.from({ length: 2 * BOSS_BADGE_PULSE + 1 }, (_, index) => BOSS_BADGE_RADIUS - BOSS_BADGE_PULSE + index)
    : [BADGE_RADIUS];

  return radii.map((radius) => keptBadge({ kind, isBoss, radius }));
};

const keptBadge = (badge: Pick<Arrow, "kind" | "isBoss"> & { radius: number }): KeptDrawing => {
  const reach = badge.radius + BADGE_MARGIN;
  const box = { left: -reach, right: reach, top: -reach, bottom: reach };

  return { key: `arrow ${badge.kind} ${badge.radius}`, box, paint: (ctx) => drawBadge(ctx, badge) };
};

const drawBadge = (ctx: Ctx, { kind, isBoss, radius }: Pick<Arrow, "kind" | "isBoss"> & { radius: number }) => {
  const badge = ellipse(0, 0, radius);
  drawShape(ctx, badge, isBoss ? PALETTE.gold : PALETTE.paper, 2.5);
  // The vegetable drawing starts at its feet, so its origin is at the bottom of the badge. The scale shrinks it to the
  // size of the badge.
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
