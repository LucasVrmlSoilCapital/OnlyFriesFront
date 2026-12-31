import { GroundZone, TICKS_PER_SECOND } from "../../../game";
import { toView } from "../projection";
import { Ctx, withTransform } from "./pen";
import { KeptDrawing, SpriteCache } from "./spriteCache";

const FADE_TICKS = TICKS_PER_SECOND / 2;

/** L'opacité de ce qui s'efface pendant sa dernière demi-seconde. */
export const remainingOpacityOf = (ticksLeft: number): number => Math.min(1, ticksLeft / FADE_TICKS);

/** Pose l'image gardée d'une zone au sol, qui s'efface quand son temps s'achève. */
export const drawKeptZone = (
  ctx: Ctx,
  spriteCache: SpriteCache,
  zone: GroundZone,
  { drawing, opacity, stretch }: { drawing: KeptDrawing; opacity: number; stretch: number },
) => {
  const { x, y } = toView(zone.position);
  // Une zone sur deux est en miroir : des zones serrées ne se répètent pas.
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
