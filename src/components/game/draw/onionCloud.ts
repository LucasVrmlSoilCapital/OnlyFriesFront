import { ONION_CLOUD, OnionCloud, TICKS_PER_SECOND } from "../../../game";
import { toView } from "../projection";
import { Ctx, drawBlob, drawShape, ellipse, fillShape, PALETTE, strokeShape, withTransform } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { SpriteBox, SpriteCache } from "./spriteCache";

const HALF_WIDTH = ONION_CLOUD.radius * FLOOR_RADIUS;
const HALF_HEIGHT = HALF_WIDTH / 2;
const PUFF_COUNT = 11;
const PUFF_RADIUS = 21;
// Le rayon d'une volute s'écarte de `PUFF_RADIUS` d'au plus ce nombre de pixels : plus grand au fond, plus petit devant.
const PUFF_RADIUS_VARIATION = 7;
// La hauteur à laquelle flottent les volutes. Devant, elles restent basses : le visage de qui se tient dedans reste
// dégagé.
const BACK_PUFF_HEIGHT = 24;
const FRONT_PUFF_HEIGHT = 6;
const BACK_OPACITY = 0.85;
const FRONT_OPACITY = 0.7;
const FADE_TICKS = TICKS_PER_SECOND / 2;
// De quelle part de sa taille la vapeur gonfle et dégonfle.
const BREATH = 0.03;

// Les volutes font le tour du cercle : le milieu reste clair pour la mascotte.
const PUFF_ANGLES = Array.from({ length: PUFF_COUNT }, (_, index) => (index / PUFF_COUNT) * 2 * Math.PI);
const BACK_PUFFS = PUFF_ANGLES.filter((angle) => Math.sin(angle) <= 0);
const FRONT_PUFFS = PUFF_ANGLES.filter((angle) => Math.sin(angle) > 0);

const BOX: SpriteBox = {
  left: -Math.ceil(HALF_WIDTH + PUFF_RADIUS),
  right: Math.ceil(HALF_WIDTH + PUFF_RADIUS),
  top: -Math.ceil(HALF_HEIGHT + BACK_PUFF_HEIGHT + PUFF_RADIUS + PUFF_RADIUS_VARIATION),
  bottom: Math.ceil(HALF_HEIGHT + PUFF_RADIUS),
};

// Des tranches d'oignon et des larmes portées par la vapeur : elles se reconnaissent sans les couleurs.
const BACK_SLICES = [
  { x: -52, y: -48, turn: -0.5 },
  { x: 40, y: -56, turn: 0.4 },
];
const FRONT_SLICES = [
  { x: 58, y: 12, turn: 1.8 },
  { x: -46, y: 20, turn: 3.6 },
];
const BACK_TEARS = [
  { x: -8, y: -62 },
  { x: -74, y: -30 },
];
const FRONT_TEARS = [{ x: 14, y: 28 }];
const SLICE_RINGS = [15, 10, 5];

/** La moitié du nuage derrière les personnages, avec le cercle au sol où il agit. */
export const drawOnionCloudBack = (ctx: Ctx, spriteCache: SpriteCache, cloud: OnionCloud, frame: number) =>
  drawHalf(ctx, spriteCache, cloud, frame, { key: "onion cloud back", paint: paintBack, opacity: BACK_OPACITY });

/** La moitié du nuage devant les personnages. */
export const drawOnionCloudFront = (ctx: Ctx, spriteCache: SpriteCache, cloud: OnionCloud, frame: number) =>
  drawHalf(ctx, spriteCache, cloud, frame, { key: "onion cloud front", paint: paintFront, opacity: FRONT_OPACITY });

interface CloudHalf {
  key: string;
  paint: (ctx: Ctx) => void;
  opacity: number;
}

// Le dessin d'une moitié est gardé, puis étiré pour que le nuage respire.
const drawHalf = (ctx: Ctx, spriteCache: SpriteCache, cloud: OnionCloud, frame: number, { key, paint, opacity }: CloudHalf) => {
  const { x, y } = toView(cloud.position);
  const stretch = 1 + Math.sin(frame * 0.06 + cloud.id) * BREATH;
  // Un nuage sur deux est en miroir : des nuages serrés ne se répètent pas.
  const isMirrored = cloud.id % 2 === 0;
  const remainingOpacity = Math.min(1, cloud.ticksLeft / FADE_TICKS);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = opacity * remainingOpacity;
    },
    () => spriteCache.draw(ctx, { key, box: BOX, paint }, { x, y, isMirrored, stretch }),
  );
};

const paintBack = (ctx: Ctx) => {
  paintReach(ctx);
  paintPuffs(ctx, BACK_PUFFS, BACK_PUFF_HEIGHT);
  paintSlicesAndTears(ctx, BACK_SLICES, BACK_TEARS);
};

const paintFront = (ctx: Ctx) => {
  paintPuffs(ctx, FRONT_PUFFS, FRONT_PUFF_HEIGHT);
  paintSlicesAndTears(ctx, FRONT_SLICES, FRONT_TEARS);
};

const paintReach = (ctx: Ctx) => {
  const edge = ellipse(0, 0, HALF_WIDTH, HALF_HEIGHT);
  fillShape(ctx, edge, "rgba(182, 92, 156, 0.2)");
  withTransform(
    ctx,
    () => ctx.setLineDash([14, 12]),
    () => {
      strokeShape(ctx, edge, 6, PALETTE.onionPurpleShade);
      strokeShape(ctx, edge, 2.5, PALETTE.onionCore);
    },
  );
};

const paintPuffs = (ctx: Ctx, angles: number[], height: number) => {
  const puffs = angles.map((angle) => {
    const radius = PUFF_RADIUS - Math.sin(angle) * PUFF_RADIUS_VARIATION;

    return ellipse(Math.cos(angle) * HALF_WIDTH * 0.85, Math.sin(angle) * HALF_HEIGHT * 0.85 - height, radius, radius * 0.85);
  });
  drawBlob(ctx, puffs, PALETTE.onionCore, 2.5);
};

const paintSlicesAndTears = (ctx: Ctx, slices: { x: number; y: number; turn: number }[], tears: { x: number; y: number }[]) => {
  slices.forEach((slice) => paintSlice(ctx, slice));
  tears.forEach(({ x, y }) => drawShape(ctx, new Path2D(`M${x} ${y - 11}q-13 19 0 20q13 -1 0 -20z`), PALETTE.tear, 2.5));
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
      SLICE_RINGS.forEach((ring) => {
        const arc = new Path2D(`M${-ring} 0a${ring} ${ring} 0 0 1 ${2 * ring} 0`);
        strokeShape(ctx, arc, 5, PALETTE.onionPurpleShade);
        strokeShape(ctx, arc, 2, PALETTE.onionPurple);
      }),
  );
};
