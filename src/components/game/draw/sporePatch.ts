import { isBloomed, Player, SPORE_PATCH, SporePatch, sporeDamageLevelOf } from "../../../game";
import { toView } from "../projection";
import { drawKeptZone } from "./keptZone";
import { Ctx, drawBlob, drawShape, ellipse, fillShape, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { SpriteBox, SpriteCache } from "./spriteCache";

const HALF_WIDTH = SPORE_PATCH.radius * FLOOR_RADIUS;
const HALF_HEIGHT = HALF_WIDTH / 2;
// Assez de lobes pour que le bord n'ait pas de creux en deçà du rayon des dégâts.
const LOBE_COUNT = 24;
const LOBE_RADIUS = 13;
// La place des petits champignons et des spores qui dépassent au-dessus de la plaque.
const HEADROOM = 24;
const WARNING_OPACITY = 1;
const BLOOM_OPACITY = 0.85;

const BOX: SpriteBox = {
  left: -Math.ceil(HALF_WIDTH + LOBE_RADIUS),
  right: Math.ceil(HALF_WIDTH + LOBE_RADIUS),
  top: -Math.ceil(HALF_HEIGHT + HEADROOM),
  bottom: Math.ceil(HALF_HEIGHT + LOBE_RADIUS),
};

// Les chevrons s'empilent au-dessus de la flèche de la mascotte, qui monte jusqu'à 160.
const LOWEST_CHEVRON_HEIGHT = 170;
const CHEVRON_SPACING = 14;
const CHEVRON = [
  { x: -15, y: 0 },
  { x: 0, y: -10 },
  { x: 15, y: 0 },
  { x: 15, y: 7 },
  { x: 0, y: -3 },
  { x: -15, y: 7 },
];

// La plaque bat : vite et fort pendant l'alerte, lentement et très peu une fois éclose.
const WARNING_PULSE = { speed: 0.35, depth: 0.05 };
const BLOOM_PULSE = { speed: 0.08, depth: 0.02 };

// Les places sont en parts de la demi-largeur et de la demi-hauteur de la plaque, celles du fond d'abord.
const BUDS = [
  { x: -0.35, y: -0.45 },
  { x: 0.5, y: -0.1 },
  { x: -0.55, y: 0.25 },
  { x: 0.15, y: 0.55 },
];
const SMALL_MUSHROOMS = [
  { x: -0.1, y: -0.75, size: 1 },
  { x: 0.55, y: -0.5, size: 0.8 },
  { x: -0.7, y: -0.25, size: 0.85 },
  { x: 0.75, y: 0.15, size: 1 },
  { x: -0.5, y: 0.45, size: 0.95 },
  { x: 0.25, y: 0.7, size: 0.8 },
];
const SPORES = [
  { x: -0.45, y: -0.55, lift: 12, radius: 4 },
  { x: 0.2, y: -0.4, lift: 18, radius: 3 },
  { x: -0.2, y: 0.05, lift: 0, radius: 5 },
  { x: 0.35, y: 0.2, lift: 10, radius: 3.5 },
  { x: 0.6, y: -0.15, lift: 0, radius: 3 },
  { x: -0.6, y: 0.05, lift: 14, radius: 3 },
  { x: 0, y: 0.45, lift: 0, radius: 4 },
  { x: 0.05, y: -0.15, lift: 22, radius: 2.5 },
];

/** La plaque de spores au sol : des pointillés et des pousses pendant l'alerte, puis un tapis de champignons. */
export const drawSporePatch = (ctx: Ctx, spriteCache: SpriteCache, patch: SporePatch, frame: number) => {
  const { key, paint, opacity, pulse } = isBloomed(patch)
    ? { key: "spore patch", paint: paintBloom, opacity: BLOOM_OPACITY, pulse: BLOOM_PULSE }
    : { key: "spore warning", paint: paintWarning, opacity: WARNING_OPACITY, pulse: WARNING_PULSE };
  const stretch = 1 + Math.sin(frame * pulse.speed + patch.id) * pulse.depth;

  drawKeptZone(ctx, spriteCache, patch, { drawing: { key, box: BOX, paint }, opacity, stretch });
};

/** Au-dessus de la mascotte dans les spores, un chevron de plus à chaque seconde : les dégâts montent. */
export const drawSporeDamageLevel = (ctx: Ctx, { position, sporeExposure }: Player) => {
  const chevronCount = sporeDamageLevelOf(sporeExposure);

  for (let index = 0; index < chevronCount; index++) {
    const { x, y } = toView(position, LOWEST_CHEVRON_HEIGHT + index * CHEVRON_SPACING);
    const corners = CHEVRON.map((corner) => ({ x: x + corner.x, y: y + corner.y }));
    drawShape(ctx, polygon(corners), PALETTE.sporeLight, 2.5);
  }
};

const paintBloom = (ctx: Ctx) => {
  const lobes = Array.from({ length: LOBE_COUNT }, (_, index) => {
    const angle = (index / LOBE_COUNT) * 2 * Math.PI;

    return ellipse(Math.cos(angle) * HALF_WIDTH * 0.92, Math.sin(angle) * HALF_HEIGHT * 0.92, LOBE_RADIUS, LOBE_RADIUS * 0.6);
  });
  drawBlob(ctx, [...lobes, ellipse(0, 0, HALF_WIDTH * 0.93, HALF_HEIGHT * 0.93)], PALETTE.spore, 3);
  fillShape(ctx, ellipse(0, 0, HALF_WIDTH * 0.62, HALF_HEIGHT * 0.62), PALETTE.sporeShade);

  SMALL_MUSHROOMS.forEach(({ x, y, size }) => paintSmallMushroom(ctx, x * HALF_WIDTH, y * HALF_HEIGHT, size));
  SPORES.forEach(({ x, y, lift, radius }) => drawShape(ctx, ellipse(x * HALF_WIDTH, y * HALF_HEIGHT - lift, radius), PALETTE.sporeLight, 2));
};

const paintWarning = (ctx: Ctx) => {
  const edge = ellipse(0, 0, HALF_WIDTH, HALF_HEIGHT);
  fillShape(ctx, edge, "rgba(122, 140, 50, 0.14)");
  // Des traits presque nuls aux bouts ronds : un cercle de points.
  withTransform(
    ctx,
    () => ctx.setLineDash([0.1, 17]),
    () => {
      strokeShape(ctx, edge, 11);
      strokeShape(ctx, edge, 6, PALETTE.sporeLight);
    },
  );
  BUDS.forEach(({ x, y }) => paintBud(ctx, x * HALF_WIDTH, y * HALF_HEIGHT));
};

const paintSmallMushroom = (ctx: Ctx, x: number, y: number, size: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.scale(size, size);
    },
    () => {
      drawShape(ctx, new Path2D("M-4 -11h8l2 11q-6 3 -12 0z"), PALETTE.mushroomStem, 2);
      drawShape(ctx, new Path2D("M-13 -9q0 -14 13 -14t13 14q-13 -5 -26 0z"), PALETTE.mushroom, 2);
      fillShape(ctx, ellipse(-4, -16, 3, 2.5), PALETTE.mushroomStem);
      fillShape(ctx, ellipse(6, -14, 2, 2), PALETTE.mushroomStem);
    },
  );
};

// Une pousse qui sort de terre : une tête ronde sur une motte.
const paintBud = (ctx: Ctx, x: number, y: number) => {
  drawShape(ctx, ellipse(x, y, 9, 3.5), PALETTE.sporeShade, 2);
  drawShape(ctx, ellipse(x, y - 5, 5, 6), PALETTE.mushroom, 2);
};
