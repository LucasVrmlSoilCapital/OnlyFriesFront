import { FlyingOnionCloud, OnionCloud, Player, Point } from "../../../game";
import { vectorTowards } from "../../../game/geometry";
import { toView } from "../projection";
import { remainingOpacityOf } from "./keptZone";
import { Ctx, drawBlob, drawShape, ellipse, fillShape, PALETTE, SHADOW, strokeShape, withTransform } from "./pen";
import { SpriteBox, SpriteCache } from "./spriteCache";

// La hauteur à laquelle un nuage vole, celle du corps de la mascotte, et celle où il pend au-dessus de sa tête.
const FLIGHT_HEIGHT = 50;
const OVER_HEAD_HEIGHT = 128;
const ON_HER_OPACITY = 0.92;
// De quelle part de sa taille la vapeur gonfle et dégonfle, et à quelle vitesse.
const BREATH = 0.05;
const BREATH_SPEED = 0.2;
const SLICE_RING_RADII = [15, 10, 5];

// Les bouffées de la traîne, la plus lointaine d'abord : leur distance à la tête, en pixels, et leur taille.
const TRAIL = [
  { distance: 78, size: 0.55 },
  { distance: 58, size: 0.75 },
  { distance: 36, size: 1 },
];

const HEAD_BOX: SpriteBox = { left: -40, right: 40, top: -44, bottom: 26 };
const PUFF_BOX: SpriteBox = { left: -22, right: 22, top: -20, bottom: 18 };
const ON_HER_BOX: SpriteBox = { left: -68, right: 68, top: -46, bottom: 62 };

/** Un nuage en vol : une tête aux sourcils froncés, coiffée d'une rondelle d'oignon, et sa traîne du côté opposé à la mascotte. */
export const drawFlyingOnionCloud = (
  ctx: Ctx,
  spriteCache: SpriteCache,
  { id, position }: FlyingOnionCloud,
  { target, frame }: { target: Point; frame: number },
) => {
  const ground = toView(position);
  const head = toView(position, FLIGHT_HEIGHT);
  const away = vectorTowards(toView(target), ground, 1);
  const stretch = breathingStretch(frame + id * 7);

  fillShape(ctx, ellipse(ground.x, ground.y, 26, 11), SHADOW);
  for (const { distance, size } of TRAIL) {
    const place = { x: head.x + away.x * distance, y: head.y + away.y * distance };
    spriteCache.draw(ctx, { key: "onion cloud puff", box: PUFF_BOX, paint: paintPuff }, { ...place, isMirrored: false, stretch: size * stretch });
  }
  spriteCache.draw(ctx, { key: "onion cloud head", box: HEAD_BOX, paint: paintHead }, { ...head, isMirrored: false, stretch });
};

/** Le nuage au-dessus de la tête de la mascotte, d'où tombent des larmes. Plusieurs nuages collés n'en font qu'un. */
export const drawOnionCloudOnPlayer = (ctx: Ctx, spriteCache: SpriteCache, clouds: OnionCloud[], player: Player, frame: number) => {
  const ticksLeft = Math.max(0, ...clouds.map((cloud) => (cloud.phase === "stuck" ? cloud.ticksLeft : 0)));
  if (ticksLeft === 0) {
    return;
  }

  const { x, y } = toView(player.position, OVER_HEAD_HEIGHT);
  const drawing = { key: "onion cloud on her", box: ON_HER_BOX, paint: paintCloudOnHer };

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = ON_HER_OPACITY * remainingOpacityOf(ticksLeft);
    },
    () => spriteCache.draw(ctx, drawing, { x, y, isMirrored: false, stretch: breathingStretch(frame) }),
  );
};

const breathingStretch = (frame: number): number => 1 + Math.sin(frame * BREATH_SPEED) * BREATH;

const paintHead = (ctx: Ctx) => {
  const puffs = [ellipse(0, 2, 24, 19), ellipse(-21, 6, 15, 13), ellipse(21, 6, 15, 13), ellipse(-11, -10, 15, 13), ellipse(12, -9, 16, 14)];
  drawBlob(ctx, puffs, PALETTE.onionCore, 3);
  paintSlice(ctx, { x: 0, y: -20, turn: 0 });
  // Des sourcils froncés : ce nuage vient pour elle.
  [-1, 1].forEach((side) => {
    strokeShape(ctx, new Path2D(`M${side * 17} -5L${side * 4} 2`), 4);
    fillShape(ctx, ellipse(side * 9, 7, 3.5), PALETTE.onionPurpleShade);
  });
};

const paintPuff = (ctx: Ctx) => {
  drawBlob(ctx, [ellipse(0, 0, 13, 11), ellipse(-9, 3, 9, 8), ellipse(9, 2, 10, 9)], PALETTE.onionCore, 2.5);
  strokeShape(ctx, new Path2D("M-7 2a7 7 0 0 1 14 0"), 2.5, PALETTE.onionPurple);
};

const paintCloudOnHer = (ctx: Ctx) => {
  const puffs = [ellipse(0, 0, 40, 22), ellipse(-36, 6, 22, 16), ellipse(36, 6, 22, 16), ellipse(-18, -12, 24, 18), ellipse(20, -12, 24, 18)];
  drawBlob(ctx, puffs, PALETTE.onionCore, 3);
  paintSlice(ctx, { x: -28, y: -10, turn: -0.5 });
  paintSlice(ctx, { x: 26, y: -12, turn: 0.4 });
  paintSlice(ctx, { x: 0, y: 8, turn: Math.PI });
  // Les larmes tombent sur les côtés : son visage reste dégagé.
  [
    { x: -54, y: 34 },
    { x: -40, y: 48 },
    { x: 44, y: 38 },
    { x: 58, y: 48 },
  ].forEach(({ x, y }) => drawShape(ctx, new Path2D(`M${x} ${y - 11}q-13 19 0 20q13 -1 0 -20z`), PALETTE.tear, 2.5));
};

// Une demi-rondelle d'oignon : ses anneaux l'un dans l'autre.
const paintSlice = (ctx: Ctx, { x, y, turn }: { x: number; y: number; turn: number }) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(turn);
    },
    () =>
      SLICE_RING_RADII.forEach((radius) => {
        const arc = new Path2D(`M${-radius} 0a${radius} ${radius} 0 0 1 ${2 * radius} 0`);
        strokeShape(ctx, arc, 3.2, PALETTE.onionPurpleShade);
        strokeShape(ctx, arc, 1.4, PALETTE.onionPurple);
      }),
  );
};
