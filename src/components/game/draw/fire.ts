import { FIRE_BLAST, FIRE_TRAIL, FireBlast, GroundZone, TrailFlame } from "../../../game";
import { drawKeptZone } from "./keptZone";
import { Ctx, drawShape, ellipse, fillShape, PALETTE } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { KeptDrawing, SpriteBox, SpriteCache } from "./spriteCache";

// La hauteur des plus grandes flammes au-dessus du sol.
const HIGHEST_TONGUE = 38;
const LINE = 2;
const FRAMES_PER_FLICKER = 8;

// La marque au sol est aussi large que le rond où le feu brûle.
const scorchOf = (radius: number) => {
  const halfWidth = radius * FLOOR_RADIUS;
  const halfHeight = halfWidth / 2;
  const box: SpriteBox = {
    left: -Math.ceil(halfWidth + LINE),
    right: Math.ceil(halfWidth + LINE),
    top: -Math.ceil(halfHeight + LINE),
    bottom: Math.ceil(halfHeight + LINE),
  };
  const paint = (ctx: Ctx) => {
    fillShape(ctx, ellipse(0, 0, halfWidth, halfHeight), "rgba(52, 25, 10, 0.55)");
    fillShape(ctx, ellipse(0, 0, halfWidth * 0.6, halfHeight * 0.6), "rgba(255, 74, 28, 0.55)");
  };

  return { box, paint };
};

const TRAIL_SCORCH: KeptDrawing = { key: "trail scorch", ...scorchOf(FIRE_TRAIL.radius) };
const BLAST_SCORCH: KeptDrawing = { key: "blast scorch", ...scorchOf(FIRE_BLAST.radius) };
const FLAME_BOX: SpriteBox = { ...TRAIL_SCORCH.box, top: -Math.ceil(HIGHEST_TONGUE + LINE) };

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

// Un rond de feu est fait des flammes de la traînée : une au milieu, et des cercles dont le dernier s'arrête à son bord.
const OUTER_RING_RADIUS = FIRE_BLAST.radius - FIRE_TRAIL.radius;
const WIDEST_GAP_BETWEEN_RINGS = 40;
const BLAST_RING_COUNT = Math.ceil(OUTER_RING_RADIUS / WIDEST_GAP_BETWEEN_RINGS);
// Chaque cercle porte six flammes de plus que le précédent, pour que l'écart entre deux flammes voisines reste le même d'un cercle à l'autre.
const FLAMES_ADDED_PER_RING = 6;

const flameOffsetsOfRing = (ringNumber: number) => {
  const radius = (OUTER_RING_RADIUS * ringNumber) / BLAST_RING_COUNT;
  const flameCount = FLAMES_ADDED_PER_RING * ringNumber;

  return Array.from({ length: flameCount }, (_, index) => {
    const angle = (index / flameCount) * 2 * Math.PI;

    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
};

const BLAST_FLAME_OFFSETS = [{ x: 0, y: 0 }, ...Array.from({ length: BLAST_RING_COUNT }, (_, index) => flameOffsetsOfRing(index + 1)).flat()];

export const flamesOfBlast = ({ id, position, ticksLeft }: FireBlast): GroundZone[] =>
  BLAST_FLAME_OFFSETS.map(({ x, y }, index) => ({ id: id + index, position: { x: position.x + x, y: position.y + y }, ticksLeft }));

export const drawTrailScorch = (ctx: Ctx, spriteCache: SpriteCache, flame: TrailFlame) =>
  drawKeptZone(ctx, spriteCache, flame, { drawing: TRAIL_SCORCH, opacity: 1, stretch: 1 });

export const drawBlastScorch = (ctx: Ctx, spriteCache: SpriteCache, blast: FireBlast) =>
  drawKeptZone(ctx, spriteCache, blast, { drawing: BLAST_SCORCH, opacity: 1, stretch: 1 });

/** Les flammes pointues d'un feu, qui vacillent. */
export const drawFlame = (ctx: Ctx, spriteCache: SpriteCache, flame: GroundZone, frame: number) => {
  // Deux feux voisins ne vacillent pas ensemble.
  const pictureIndex = Math.floor((frame + flame.id * 5) / FRAMES_PER_FLICKER) % FLAME_PICTURES.length;
  const paint = (spriteCtx: Ctx) => FLAME_PICTURES[pictureIndex].forEach((tongue) => paintTongue(spriteCtx, tongue));

  drawKeptZone(ctx, spriteCache, flame, { drawing: { key: `flame ${pictureIndex}`, box: FLAME_BOX, paint }, opacity: 1, stretch: 1 });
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
