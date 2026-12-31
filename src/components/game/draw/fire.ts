import { FIRE_TRAIL, GroundZone, TrailFlame } from "../../../game";
import { drawKeptZone } from "./keptZone";
import { Ctx, drawShape, ellipse, fillShape, PALETTE } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { SpriteBox, SpriteCache } from "./spriteCache";

const HALF_WIDTH = FIRE_TRAIL.radius * FLOOR_RADIUS;
const HALF_HEIGHT = HALF_WIDTH / 2;
// La hauteur des plus grandes flammes au-dessus du sol.
const HIGHEST_TONGUE = 38;
const LINE = 2;
const FRAMES_PER_FLICKER = 8;

const SCORCH_BOX: SpriteBox = {
  left: -Math.ceil(HALF_WIDTH + LINE),
  right: Math.ceil(HALF_WIDTH + LINE),
  top: -Math.ceil(HALF_HEIGHT + LINE),
  bottom: Math.ceil(HALF_HEIGHT + LINE),
};
const FLAME_BOX: SpriteBox = { ...SCORCH_BOX, top: -Math.ceil(HIGHEST_TONGUE + LINE) };

interface Tongue {
  x: number;
  y: number;
  height: number;
  /** De combien la pointe penche sur le côté. */
  lean: number;
}

// Les deux images entre lesquelles la flamme vacille, les langues du fond d'abord.
const FLAME_PICTURES: Tongue[][] = [
  [
    { x: -12, y: -2, height: 24, lean: -5 },
    { x: 11, y: -3, height: 30, lean: 4 },
    { x: -1, y: 5, height: 36, lean: 3 },
  ],
  [
    { x: -10, y: -3, height: 32, lean: -2 },
    { x: 12, y: -1, height: 23, lean: 6 },
    { x: 1, y: 5, height: 30, lean: -5 },
  ],
];

/** La marque noircie au sol sous un feu : sa largeur est celle où le feu brûle. */
export const drawScorch = (ctx: Ctx, spriteCache: SpriteCache, flame: TrailFlame) =>
  drawKeptZone(ctx, spriteCache, flame, { drawing: { key: "trail scorch", box: SCORCH_BOX, paint: paintScorch }, opacity: 1, stretch: 1 });

/** Les flammes pointues d'un feu, qui vacillent. */
export const drawFlame = (ctx: Ctx, spriteCache: SpriteCache, flame: GroundZone, frame: number) => {
  // Deux feux voisins ne vacillent pas ensemble.
  const pictureIndex = Math.floor((frame + flame.id * 5) / FRAMES_PER_FLICKER) % FLAME_PICTURES.length;
  const paint = (spriteCtx: Ctx) => FLAME_PICTURES[pictureIndex].forEach((tongue) => paintTongue(spriteCtx, tongue));

  drawKeptZone(ctx, spriteCache, flame, { drawing: { key: `flame ${pictureIndex}`, box: FLAME_BOX, paint }, opacity: 1, stretch: 1 });
};

const paintScorch = (ctx: Ctx) => {
  fillShape(ctx, ellipse(0, 0, HALF_WIDTH, HALF_HEIGHT), "rgba(52, 25, 10, 0.55)");
  fillShape(ctx, ellipse(0, 0, HALF_WIDTH * 0.6, HALF_HEIGHT * 0.6), "rgba(255, 74, 28, 0.55)");
};

// Trois pointes l'une dans l'autre : le rouge, l'orange et le cœur jaune.
const paintTongue = (ctx: Ctx, tongue: Tongue) => {
  drawShape(ctx, tonguePath(tongue, 1), PALETTE.chiliHot, LINE);
  fillShape(ctx, tonguePath(tongue, 0.68), PALETTE.samurai);
  fillShape(ctx, tonguePath(tongue, 0.38), PALETTE.flame);
};

// Une goutte la pointe en haut, avec un crochet sur un flanc : la silhouette d'une flamme.
const tonguePath = ({ x, y, height, lean }: Tongue, share: number): Path2D => {
  const tall = height * share;
  const wide = 9 * share;
  const tip = x + lean * share;

  return new Path2D(
    `M${x - wide} ${y}Q${x - wide * 1.2} ${y - tall * 0.45} ${x - wide * 0.3} ${y - tall * 0.55}` +
      `Q${x - wide * 0.2} ${y - tall * 0.8} ${tip} ${y - tall}` +
      `Q${x + wide * 0.3} ${y - tall * 0.6} ${x + wide * 0.8} ${y - tall * 0.5}` +
      `Q${x + wide * 1.3} ${y - tall * 0.2} ${x + wide} ${y}Q${x} ${y + wide * 0.6} ${x - wide} ${y}Z`,
  );
};
