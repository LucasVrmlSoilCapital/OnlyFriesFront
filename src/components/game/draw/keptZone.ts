import { GroundZone, TICKS_PER_SECOND } from "../../../game";
import { toView } from "../projection";
import { Ctx, withTransform } from "./pen";
import { KeptDrawing, SpriteCache } from "./spriteCache";

const FADE_TICKS = TICKS_PER_SECOND / 2;

/** The opacity of what fades during its last half second. */
export const remainingOpacityOf = (ticksLeft: number): number => Math.min(1, ticksLeft / FADE_TICKS);

/** Lays the kept image of a ground zone, which fades as its time runs out. */
export const drawKeptZone = (
  ctx: Ctx,
  spriteCache: SpriteCache,
  zone: GroundZone,
  { drawing, opacity, stretch }: { drawing: KeptDrawing; opacity: number; stretch: number },
) => {
  const { x, y } = toView(zone.position);
  // One zone in two is mirrored: crowded zones do not repeat.
  const isMirrored = zone.id % 2 === 0;
  const remainingOpacity = remainingOpacityOf(zone.ticksLeft);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = opacity * remainingOpacity;
    },
    () => spriteCache.draw(ctx, drawing, { x, y, isMirrored, stretch }),
  );
};
