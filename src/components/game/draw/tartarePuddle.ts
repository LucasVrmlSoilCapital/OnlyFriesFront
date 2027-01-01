import { TartarePuddle, UPGRADES } from "../../../game";
import { drawKeptZone } from "./keptZone";
import { Ctx, drawBlob, drawShape, ellipse, PALETTE, roundedBox } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { KeptDrawing, SpriteBox, SpriteCache } from "./spriteCache";

const HALF_WIDTH = UPGRADES.tartare.radius * FLOOR_RADIUS;
const HALF_HEIGHT = HALF_WIDTH / 2;
const LOBE_COUNT = 7;
const LOBE_RADIUS = 10;
const OUTLINE_WIDTH = 2.5;

const BOX: SpriteBox = {
  left: -Math.ceil(HALF_WIDTH + LOBE_RADIUS + OUTLINE_WIDTH),
  right: Math.ceil(HALF_WIDTH + LOBE_RADIUS + OUTLINE_WIDTH),
  top: -Math.ceil(HALF_HEIGHT + LOBE_RADIUS + OUTLINE_WIDTH),
  bottom: Math.ceil(HALF_HEIGHT + LOBE_RADIUS + OUTLINE_WIDTH),
};

// Les places sont en parts de la demi-largeur et de la demi-hauteur de la flaque.
const PICKLE_BITS = [
  { x: -0.5, y: -0.15 },
  { x: 0.25, y: -0.45 },
  { x: 0.45, y: 0.25 },
  { x: -0.15, y: 0.4 },
];
const HERBS = [
  { x: -0.2, y: -0.4 },
  { x: 0.6, y: -0.15 },
  { x: -0.6, y: 0.25 },
  { x: 0.1, y: 0.05 },
  { x: 0.2, y: 0.55 },
];

const paintPuddle = (ctx: Ctx) => {
  const lobes = Array.from({ length: LOBE_COUNT }, (_, index) => {
    const angle = (index / LOBE_COUNT) * 2 * Math.PI;

    return ellipse(Math.cos(angle) * HALF_WIDTH, Math.sin(angle) * HALF_HEIGHT, LOBE_RADIUS, LOBE_RADIUS * 0.6);
  });
  drawBlob(ctx, [ellipse(0, 0, HALF_WIDTH, HALF_HEIGHT), ...lobes], PALETTE.tartare, OUTLINE_WIDTH);
  PICKLE_BITS.forEach(({ x, y }) => drawShape(ctx, roundedBox(x * HALF_WIDTH - 5, y * HALF_HEIGHT - 3, 10, 6, 2), PALETTE.leafLight, 1.5));
  HERBS.forEach(({ x, y }) => drawShape(ctx, ellipse(x * HALF_WIDTH, y * HALF_HEIGHT, 3, 2), PALETTE.broccoli, 1));
};

const PUDDLE: KeptDrawing = { key: "tartare puddle", box: BOX, paint: paintPuddle };

/** La flaque de tartare au sol, qui s'efface quand son temps s'achève. */
export const drawTartarePuddle = (ctx: Ctx, spriteCache: SpriteCache, puddle: TartarePuddle) =>
  drawKeptZone(ctx, spriteCache, puddle, { drawing: PUDDLE, opacity: 0.9, stretch: 1 });
