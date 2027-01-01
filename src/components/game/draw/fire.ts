import { FIRE_TRAIL, GroundZone, PiliPiliFlame, TrailFlame, UPGRADES } from "../../../game";
import { drawKeptZone } from "./keptZone";
import { Ctx, drawShape, ellipse, fillShape, PALETTE } from "./pen";
import { FLOOR_RADIUS } from "./scenery";
import { KeptDrawing, SpriteBox, SpriteCache } from "./spriteCache";

// La hauteur des plus grandes flammes au-dessus du sol.
const HIGHEST_TONGUE = 38;
const LINE = 2;
const FRAMES_PER_FLICKER = 8;
// La taille de la langue du milieu et de celle du cœur, en part de la taille de la langue extérieure.
const MIDDLE_SHARE = 0.68;
const HEART_SHARE = 0.38;

// La marque au sol est aussi large que le rond où le feu brûle.
const scorchOf = (radius: number, { edge, heart }: { edge: string; heart: string }) => {
  const halfWidth = radius * FLOOR_RADIUS;
  const halfHeight = halfWidth / 2;
  const box: SpriteBox = {
    left: -Math.ceil(halfWidth + LINE),
    right: Math.ceil(halfWidth + LINE),
    top: -Math.ceil(halfHeight + LINE),
    bottom: Math.ceil(halfHeight + LINE),
  };
  const paint = (ctx: Ctx) => {
    fillShape(ctx, ellipse(0, 0, halfWidth, halfHeight), edge);
    fillShape(ctx, ellipse(0, 0, halfWidth * 0.6, halfHeight * 0.6), heart);
  };

  return { box, paint };
};

const TRAIL_SCORCH: KeptDrawing = {
  key: "trail scorch",
  ...scorchOf(FIRE_TRAIL.radius, { edge: "rgba(52, 25, 10, 0.55)", heart: "rgba(255, 74, 28, 0.55)" }),
};
const FLAME_BOX: SpriteBox = { ...TRAIL_SCORCH.box, top: -Math.ceil(HIGHEST_TONGUE + LINE) };

// Le feu du pili-pili ne brûle pas la mascotte : bleu et bas, il ne se confond pas avec celui du piment.
const PILI_PILI_SCORCH: KeptDrawing = {
  key: "pili-pili scorch",
  ...scorchOf(UPGRADES.piliPili.radius, { edge: "rgba(30, 60, 150, 0.4)", heart: "rgba(90, 190, 255, 0.6)" }),
};
const HIGHEST_PILI_PILI_TONGUE = 22;
const PILI_PILI_FLAME_BOX: SpriteBox = { ...PILI_PILI_SCORCH.box, top: -Math.ceil(HIGHEST_PILI_PILI_TONGUE + LINE) };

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

const PILI_PILI_FLAME_PICTURES: Tongue[][] = [
  [
    { x: -11, y: 0, height: 15, lean: -2 },
    { x: 11, y: 0, height: 19, lean: 1 },
    { x: 0, y: 5, height: 22, lean: 0 },
  ],
  [
    { x: -10, y: -1, height: 20, lean: -1 },
    { x: 12, y: 1, height: 14, lean: 2 },
    { x: 1, y: 5, height: 18, lean: 1 },
  ],
];

export const drawTrailScorch = (ctx: Ctx, spriteCache: SpriteCache, flame: TrailFlame) =>
  drawKeptZone(ctx, spriteCache, flame, { drawing: TRAIL_SCORCH, opacity: 1, stretch: 1 });

export const drawPiliPiliScorch = (ctx: Ctx, spriteCache: SpriteCache, flame: PiliPiliFlame) =>
  drawKeptZone(ctx, spriteCache, flame, { drawing: PILI_PILI_SCORCH, opacity: 1, stretch: 1 });

/** Les flammes pointues d'un feu, qui vacillent. */
export const drawFlame = (ctx: Ctx, spriteCache: SpriteCache, flame: GroundZone, frame: number) =>
  drawFlickeringFlame(ctx, spriteCache, flame, frame, { keyPrefix: "flame", box: FLAME_BOX, pictures: FLAME_PICTURES, paintTongue: paintChiliTongue });

/** Les flammes rondes d'un feu du pili-pili, qui vacillent. */
export const drawPiliPiliFlame = (ctx: Ctx, spriteCache: SpriteCache, flame: PiliPiliFlame, frame: number) =>
  drawFlickeringFlame(ctx, spriteCache, flame, frame, { keyPrefix: "pili-pili flame", box: PILI_PILI_FLAME_BOX, pictures: PILI_PILI_FLAME_PICTURES, paintTongue: paintPiliPiliTongue });

interface FlameStyle {
  /** Le début de la clé des images gardées. */
  keyPrefix: string;
  box: SpriteBox;
  /** Les images entre lesquelles la flamme vacille, les langues du fond d'abord. */
  pictures: Tongue[][];
  paintTongue: (ctx: Ctx, tongue: Tongue) => void;
}

const drawFlickeringFlame = (ctx: Ctx, spriteCache: SpriteCache, flame: GroundZone, frame: number, { keyPrefix, box, pictures, paintTongue }: FlameStyle) => {
  // Deux feux voisins ne vacillent pas ensemble.
  const pictureIndex = Math.floor((frame + flame.id * 5) / FRAMES_PER_FLICKER) % pictures.length;
  const paint = (spriteCtx: Ctx) => pictures[pictureIndex].forEach((tongue) => paintTongue(spriteCtx, tongue));

  drawKeptZone(ctx, spriteCache, flame, { drawing: { key: `${keyPrefix} ${pictureIndex}`, box, paint }, opacity: 1, stretch: 1 });
};

// Trois pointes l'une dans l'autre : le rouge, l'orange et le cœur jaune.
const paintChiliTongue = (ctx: Ctx, tongue: Tongue) =>
  paintNestedTongue(ctx, tongue, chiliTonguePath, { edge: PALETTE.chiliHot, middle: PALETTE.samurai, heart: PALETTE.flame });

// La même forme trois fois, de plus en plus petite.
const paintNestedTongue = (
  ctx: Ctx,
  tongue: Tongue,
  tonguePathOf: (tongue: Tongue, share: number) => Path2D,
  { edge, middle, heart }: { edge: string; middle: string; heart: string },
) => {
  drawShape(ctx, tonguePathOf(tongue, 1), edge, LINE);
  fillShape(ctx, tonguePathOf(tongue, MIDDLE_SHARE), middle);
  fillShape(ctx, tonguePathOf(tongue, HEART_SHARE), heart);
};

// Une goutte la pointe en haut, avec un crochet sur un flanc : la silhouette d'une flamme.
const chiliTonguePath = (tongue: Tongue, share: number): Path2D => {
  const { x, y } = tongue;
  const { tall, wide, tip } = tongueSizeOf(tongue, share);

  return new Path2D(
    `M${x - wide} ${y}Q${x - wide * 1.2} ${y - tall * 0.45} ${x - wide * 0.3} ${y - tall * 0.55}` +
      `Q${x - wide * 0.2} ${y - tall * 0.8} ${tip} ${y - tall}` +
      `Q${x + wide * 0.3} ${y - tall * 0.6} ${x + wide * 0.8} ${y - tall * 0.5}` +
      `Q${x + wide * 1.3} ${y - tall * 0.2} ${x + wide} ${y}Q${x} ${y + wide * 0.6} ${x - wide} ${y}Z`,
  );
};

// La hauteur, la demi-largeur et la place de la pointe d'une langue réduite à la part `share`.
const tongueSizeOf = ({ x, height, lean }: Tongue, share: number) => ({ tall: height * share, wide: 9 * share, tip: x + lean * share });

// Le bleu, le bleu clair et le cœur presque blanc.
const paintPiliPiliTongue = (ctx: Ctx, tongue: Tongue) =>
  paintNestedTongue(ctx, tongue, piliPiliTonguePath, { edge: PALETTE.blueFlame, middle: PALETTE.blueFlameLight, heart: PALETTE.blueFlameCore });

// Une goutte ventrue à la pointe en haut, sans le crochet des flammes du piment.
const piliPiliTonguePath = (tongue: Tongue, share: number): Path2D => {
  const { x, y } = tongue;
  const { tall, wide, tip } = tongueSizeOf(tongue, share);

  return new Path2D(
    `M${x - wide} ${y}Q${x - wide * 1.5} ${y - tall * 0.6} ${tip} ${y - tall}` +
      `Q${x + wide * 1.5} ${y - tall * 0.6} ${x + wide} ${y}Q${x} ${y + wide * 0.8} ${x - wide} ${y}Z`,
  );
};
