import { Enemy, ENEMIES, GARLIC_SPEED_UP, Point } from "../../../game";
import { toView } from "../projection";
import { Ctx, drawShape, ellipse, fillShape, PALETTE, strokeShape, withTransform } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { SpriteBox, SpriteCache } from "./spriteCache";

const HALF_WIDTH = GARLIC_SPEED_UP.reach * FLOOR_RADIUS;
const HALF_HEIGHT = HALF_WIDTH / 2;
const CLOVE_COUNT = 28;
const CLOVE = "M0 -11Q9 -2 6 5Q0 10 -6 5Q-9 -2 0 -11Z";
// The position of the cloves straddling the edge.
const CLOVE_ROOM = 14;

const REACH_BOX: SpriteBox = {
  left: -Math.ceil(HALF_WIDTH + CLOVE_ROOM),
  right: Math.ceil(HALF_WIDTH + CLOVE_ROOM),
  top: -Math.ceil(HALF_HEIGHT + CLOVE_ROOM),
  bottom: Math.ceil(HALF_HEIGHT + CLOVE_ROOM),
};

const MARK_BOX: SpriteBox = { left: -26, right: 18, top: -15, bottom: 15 };
// Two chevrons, preceded by speed lines: the tip is to the right.
const CHEVRONS = "M-9 -9L0 0L-9 9M2 -9L11 0L2 9";
const SPEED_LINES = "M-22 -5h7M-19 5h5";
const MARK_SWAY = { speed: 0.3, amplitude: 3 };

/** A garlic's range on the ground: a crown of cloves. Draws nothing for another vegetable. */
export const drawSpeedUpReach = (ctx: Ctx, spriteCache: SpriteCache, { kind, position }: Enemy) => {
  if (ENEMIES[kind].power?.type !== "speedUp") {
    return;
  }

  spriteCache.draw(ctx, { key: "speed-up reach", box: REACH_BOX, paint: paintReach }, { ...toView(position), isMirrored: false });
};

/** The mark of a sped-up vegetable, centered on the given point, turned the way it walks. */
export const drawSpeedUpMark = (ctx: Ctx, spriteCache: SpriteCache, { x, y }: Point, { facing, frame }: { facing: 1 | -1; frame: number }) => {
  const sway = Math.sin(frame * MARK_SWAY.speed) * MARK_SWAY.amplitude;

  spriteCache.draw(ctx, { key: "speed-up mark", box: MARK_BOX, paint: paintMark }, { x: x + sway * facing, y, isMirrored: facing === -1 });
};

const paintReach = (ctx: Ctx) => {
  const edge = ellipse(0, 0, HALF_WIDTH, HALF_HEIGHT);
  fillShape(ctx, edge, "rgba(169, 127, 181, 0.1)");
  strokeShape(ctx, edge, 3, PALETTE.garlicStreak);

  Array.from({ length: CLOVE_COUNT }, (_, index) => (index / CLOVE_COUNT) * 2 * Math.PI).forEach((angle) => paintClove(ctx, angle));
};

// A clove set on the edge, tip outward.
const paintClove = (ctx: Ctx, angle: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(Math.cos(angle) * HALF_WIDTH, Math.sin(angle) * HALF_HEIGHT);
      ctx.rotate(Math.atan2(Math.sin(angle) * HALF_WIDTH, Math.cos(angle) * HALF_HEIGHT) + Math.PI / 2);
    },
    () => drawShape(ctx, new Path2D(CLOVE), PALETTE.garlic, 2.5),
  );
};

const paintMark = (ctx: Ctx) => {
  const chevrons = new Path2D(CHEVRONS);
  const lines = new Path2D(SPEED_LINES);

  strokeShape(ctx, lines, 3);
  strokeShape(ctx, chevrons, 9);
  strokeShape(ctx, chevrons, 4, PALETTE.garlic);
};
