import type { ParseKeys } from "i18next";
import { BigLeaf, BossKind, BURGER, Drop, DropKind, DROPS, ENEMIES, Enemy, EnemyShot, Jump, JumpPower, ONION_LAYERS, Point, Shot, ThrownBurger, WAVES } from "../../../game";
import { arrivalKeyOf, BOSS_TEXT_KEYS } from "../bossTexts";
import { i18n } from "../../../i18n";
import { toView, SHOT_HEIGHT, VIEW } from "../projection";
import { Effect, EFFECT_TICKS, SplatKind, Stain } from "../scene";
import { drawFricadelle } from "./fricadelle";
import { drawFryFork } from "./fryFork";
import { FLOOR_RADIUS } from "./scenery";
import { Ctx, drawBlob, drawShape, ellipse, fillShape, noise, PALETTE, polygon, roundedBox, star, strokeShape, withTransform, INK, SHADOW } from "./pen";
import { SpriteBox, SpriteCache } from "./spriteCache";
import { drawVegetable } from "./vegetables";

const LINE = 2.5;
const BURGER_ARC_HEIGHT = 150;
// La fricadelle en vol, par rapport à celle que la mascotte tient dans son repère.
const FRICADELLE_FLYING_SCALE = 0.45;
// En radians.
const FRICADELLE_TURN_PER_FRAME = 0.4;
// Plus large que nature pour sa longueur : à cette taille, ses dents se lisent encore.
const FLYING_FRY_FORK_SIZE = { length: 64, width: 17 };
// Un objet qui clignote est montré pendant ce nombre de ticks, puis caché pendant autant de ticks.
const TICKS_PER_BLINK_STATE = 10;
// Le nombre de formes de flaque différentes : deux légumes peuvent avoir la même.
const PUDDLE_SHAPE_COUNT = 8;
// De combien de pixels une flaque s'élargit et se resserre.
const PUDDLE_PULSE = 2;
const SMALLEST_SPLASH = { radiusX: 6, radiusY: 4 };
const LARGEST_SPLASH = { radiusX: 12, radiusY: 6 };
const SPLAT_COLORS: Record<SplatKind, string> = {
  ketchup: PALETTE.ketchup,
  kernel: PALETTE.corn,
  popcorn: PALETTE.paper,
  floret: PALETTE.broccoli,
  crown: PALETTE.broccoli,
  smallFloret: PALETTE.broccoliLight,
  leaf: PALETTE.sprout,
  bitterLeaf: PALETTE.chiconTip,
  seed: PALETTE.tomato,
  fireBall: PALETTE.chiliHot,
};
const DEBRIS_COLORS = {
  broccoli: PALETTE.broccoli,
  broccoliTwoFlorets: PALETTE.broccoli,
  broccoliCrownOnly: PALETTE.broccoli,
  broccoliStalk: PALETTE.stem,
  carrot: PALETTE.carrot,
  tomato: PALETTE.tomato,
  corn: PALETTE.corn,
  peapod: PALETTE.lettuce,
  pea: PALETTE.stem,
  chili: PALETTE.chili,
  onion: PALETTE.onion,
  mushroom: PALETTE.mushroom,
  garlic: PALETTE.garlic,
  sprout: PALETTE.sprout,
  endive: PALETTE.chiconLeaf,
  endiveHeart: PALETTE.chiconHeart,
};
// Les couleurs des morceaux qui giclent de la fricadelle spéciale : mayo, ketchup, oignon cru et viande.
const FRICADELLE_SPECIALE_COLORS = [PALETTE.mayo, PALETTE.ketchup, PALETTE.paper, PALETTE.meat];
// La hauteur des traits d'un légume poussé, au-dessus du sol.
const PUSH_STREAKS_HEIGHT = 22;
const INGREDIENT_COLORS = [PALETTE.lettuce, PALETTE.ketchup, PALETTE.cheese, PALETTE.bun, PALETTE.meat];
const PICKUP_SHOUTS: Record<DropKind, { textKey: ParseKeys; color: string } | null> = {
  fries: null,
  burger: null,
  mayo: { textKey: "game.shouts.mayoPickup", color: PALETTE.mayo },
  samurai: { textKey: "game.shouts.samuraiPickup", color: PALETTE.samurai },
};

export const drawStain = (ctx: Ctx, { id, position, splat, size }: Stain) => {
  const { x, y } = toView(position);
  const droplets = Array.from({ length: 6 }, (_, index) => {
    const angle = noise(id, index) * 2 * Math.PI;
    const reach = (6 + noise(index, id) * 12) * size;
    const radius = (2 + noise(id + index, 3) * 4) * size;

    return ellipse(x + Math.cos(angle) * reach, y + (Math.sin(angle) * reach) / 2, radius, radius / 2);
  });

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 0.55;
    },
    () => [ellipse(x, y, 11 * size, 5.5 * size), ...droplets].forEach((drop) => fillShape(ctx, drop, SPLAT_COLORS[splat])),
  );
};

/** La fricadelle lancée, qui tourne sur elle-même en volant. */
export const drawFlyingFricadelle = (ctx: Ctx, shot: Shot, frame: number) => {
  const { floor } = headingOf(shot);
  fillShape(ctx, ellipse(floor.x, floor.y, 22, 7), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(frame * FRICADELLE_TURN_PER_FRAME);
      ctx.scale(FRICADELLE_FLYING_SCALE, FRICADELLE_FLYING_SCALE);
    },
    () => drawFricadelle(ctx),
  );
};

/** La petite fourchette du pic à frites, qui file les pointes en avant. */
export const drawFlyingFryFork = (ctx: Ctx, shot: Shot) => {
  const { floor, angle } = headingOf(shot);
  fillShape(ctx, ellipse(floor.x, floor.y, 15, 5), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(angle);
    },
    () => drawFryFork(ctx, FLYING_FRY_FORK_SIZE, LINE),
  );
};

/** Une giclée de ketchup allongée dans le sens du tir, avec ses gouttes. */
export const drawKetchupShot = (ctx: Ctx, shot: Shot, { frame, isSpicy }: { frame: number; isSpicy: boolean }) => {
  const { floor, angle } = headingOf(shot);
  fillShape(ctx, ellipse(floor.x, floor.y, 9, 4), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(angle);
    },
    () => {
      const wobble = Math.sin(frame * 0.9) * 2;
      drawBlob(
        ctx,
        [ellipse(0, 0, 11, 7.5), ellipse(-12, wobble / 2, 6, 5), ellipse(-22, -wobble, 3.5), ellipse(-30, wobble, 2.2)],
        isSpicy ? PALETTE.samurai : PALETTE.ketchup,
        LINE,
      );
      fillShape(ctx, ellipse(3, -3, 4, 2), isSpicy ? PALETTE.flame : PALETTE.ketchupLight);
    },
  );
};

// La grande feuille du Baron : un croissant de chicon aux deux bouts verts, qui tourne comme un boomerang.
const BIG_LEAF_BLADE = "M-48 20Q-40 -30 0 -34Q40 -30 48 20Q26 -2 0 -4Q-26 -2 -48 20Z";
const BIG_LEAF_TIPS = "M-48 20Q-47 2 -38 -14Q-34 -2 -27 0Q-38 6 -48 20ZM48 20Q47 2 38 -14Q34 -2 27 0Q38 6 48 20Z";

export const drawBigLeaf = (ctx: Ctx, { id, position }: BigLeaf, frame: number) => {
  const floor = toView(position);
  fillShape(ctx, ellipse(floor.x, floor.y, 30, 13), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(frame * 0.35 + id);
    },
    () => {
      fillShape(ctx, ellipse(0, 0, 52), "rgba(255, 251, 239, 0.4)");
      // Les traits de vitesse, derrière chaque bout.
      strokeShape(ctx, new Path2D("M-44 36Q-58 20 -60 0M44 -30Q56 -16 60 4"), 4, PALETTE.paper);
      drawShape(ctx, new Path2D(BIG_LEAF_BLADE), PALETTE.chicon, LINE + 1);
      drawShape(ctx, new Path2D(BIG_LEAF_TIPS), PALETTE.chiconTip, LINE);
      strokeShape(ctx, new Path2D("M-30 -6Q0 -30 30 -6"), 3, PALETTE.chiconShade);
    },
  );
};

export const drawEnemyShot = (ctx: Ctx, spriteCache: SpriteCache, shot: EnemyShot, frame: number) =>
  ENEMY_SHOTS[shot.kind](ctx, shot, frame, spriteCache);

export const drawBurger = (ctx: Ctx, x: number, y: number, size: number, turn = 0) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.scale(size, size);
    },
    () => {
      drawShape(ctx, new Path2D("M-18 6h36q0 11 -12 11h-12q-12 0 -12 -11z"), PALETTE.bun, LINE);
      drawShape(ctx, roundedBox(-19, -1, 38, 9, 4), PALETTE.meat, LINE);
      drawShape(ctx, new Path2D("M-17 0l8 7l6 -7z"), PALETTE.cheese, LINE);
      drawShape(ctx, new Path2D("M-20 -1q5 7 10 0q5 7 10 0q5 7 10 0q5 7 10 0v-4h-40z"), PALETTE.lettuce, LINE);
      drawShape(ctx, new Path2D("M-18 -5q0 -15 18 -15t18 15z"), PALETTE.bun, LINE);
      [
        { x: -8, y: -12 },
        { x: 2, y: -15 },
        { x: 9, y: -10 },
      ].forEach((seed) => fillShape(ctx, ellipse(seed.x, seed.y, 2, 1.3), PALETTE.paper));
    },
  );
};

/** Le burger lancé, en cloche, et la cible au sol où il va tomber. */
export const drawThrownBurger = (ctx: Ctx, { thrownFrom, target, ticksLeft, blastRadius }: ThrownBurger, frame: number) => {
  const progress = 1 - ticksLeft / BURGER.flightTicks;
  const floor = toView({ x: thrownFrom.x + (target.x - thrownFrom.x) * progress, y: thrownFrom.y + (target.y - thrownFrom.y) * progress });
  const height = SHOT_HEIGHT * (1 - progress) + 4 * BURGER_ARC_HEIGHT * progress * (1 - progress);
  drawTarget(ctx, target, blastRadius, frame);

  fillShape(ctx, ellipse(floor.x, floor.y, 16, 7), SHADOW);
  drawBurger(ctx, floor.x, floor.y - height, 1.15, progress * 9);
};

/** Un objet à ramasser : il flotte au-dessus d'un halo. */
export const drawDrop = (ctx: Ctx, { id, kind, position, ticksLeft }: Drop, frame: number) => {
  if (isBlinkedOut(ticksLeft)) {
    return;
  }

  const { x, y } = toView(position);
  const lift = 14 + Math.sin(frame * 0.1 + id) * 5;
  const pulse = 1 + Math.sin(frame * 0.15 + id) * 0.12;
  fillShape(ctx, ellipse(x, y, 24 * pulse, 12 * pulse), "rgba(255, 251, 239, 0.75)");
  strokeShape(ctx, ellipse(x, y, 24 * pulse, 12 * pulse), 2, PALETTE.page);
  fillShape(ctx, ellipse(x, y, 11, 5), SHADOW);

  const tilt = Math.sin(frame * 0.06 + id) * 0.12;
  switch (kind) {
    case "burger":
      drawBurger(ctx, x, y - lift - 12, 1.1, tilt);
      break;
    case "fries":
      drawFriesBox(ctx, x, y - lift);
      break;
    case "mayo":
      drawMayoJar(ctx, x, y - lift, tilt, frame + id * 29);
      break;
    case "samurai":
      drawSamuraiBottle(ctx, x, y - lift, tilt, frame + id * 29);
      break;
  }
  const sparkle = (frame + id * 13) % 60;
  if (sparkle < 24) {
    drawShape(ctx, star(x + 19, y - lift - 24, 6 * Math.sin((sparkle / 24) * Math.PI), sparkle * 0.1), PALETTE.paper, 1.5);
  }
};

/** La charge d'un légume, au sol : la ligne qu'il va suivre pendant l'élan, des traînées derrière lui ensuite. */
export const drawDash = (ctx: Ctx, { kind, position, dash }: Enemy, frame: number) => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "dash" || dash === null || dash.phase === "resting") {
    return;
  }

  const pointAhead = (distance: number) =>
    toView({ x: position.x + dash.direction.x * distance, y: position.y + dash.direction.y * distance });
  if (dash.phase === "windup") {
    drawDashAim(ctx, pointAhead(ENEMIES[kind].radius), pointAhead(power.dashSpeed * power.dashTicks), frame);
    return;
  }

  [-14, 0, 14].forEach((offset, index) => {
    const from = pointAhead(-30 - index * 6);
    const to = pointAhead(-100 - ((frame * 7 + index * 23) % 40));
    strokeShape(ctx, new Path2D(`M${from.x} ${from.y - 30 + offset}L${to.x} ${to.y - 30 + offset}`), 5, PALETTE.paper);
  });
};

/** L'endroit où un légume va retomber : le cercle du souffle, qui se remplit jusqu'à l'impact. */
export const drawJumpWarning = (ctx: Ctx, { kind, jump }: Enemy, frame: number) => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "jump" || (jump?.phase !== "crouching" && jump?.phase !== "airborne")) {
    return;
  }

  const { x, y } = toView(jump.target);
  const width = power.blastRadius * FLOOR_RADIUS;
  const filledWidth = width * warnedShare(jump, power);
  fillShape(ctx, ellipse(x, y, width, width / 2), "rgba(255, 122, 92, 0.28)");
  fillShape(ctx, ellipse(x, y, filledWidth, filledWidth / 2), "rgba(214, 48, 32, 0.45)");
  strokeShape(ctx, ellipse(x, y, width, width / 2), 9);
  withTransform(
    ctx,
    () => ctx.setLineDash([22, 14]),
    () => {
      ctx.lineDashOffset = -frame * 3;
      strokeShape(ctx, ellipse(x, y, width, width / 2), 5, PALETTE.page);
    },
  );
};

/** La flaque où un légume patauge : son dessin est gardé, seule sa bulle est retracée à chaque image. */
export const drawMayoPuddle = (ctx: Ctx, spriteCache: SpriteCache, { id, kind, position }: Enemy, frame: number) => {
  const { x, y } = toView(position);
  const restingRadiusX = ENEMIES[kind].radius * FLOOR_RADIUS * 1.35;
  const radiusX = restingRadiusX + Math.sin(frame * 0.08 + id) * PUDDLE_PULSE;
  const shapeIndex = id % PUDDLE_SHAPE_COUNT;
  const key = `puddle ${kind} ${shapeIndex}`;
  const standInGroup = `puddle ${kind}`;
  const paint = (spriteCtx: Ctx) => paintPuddle(spriteCtx, shapeIndex, restingRadiusX);
  // La flaque s'élargit et se resserre en étirant son image : la retracer à chaque largeur coûterait trop.
  spriteCache.draw(ctx, { key, standInGroup, box: puddleBox(restingRadiusX), paint }, { x, y, isMirrored: false, stretch: radiusX / restingRadiusX });

  const bubble = (frame + id * 23) % 50;
  strokeShape(ctx, ellipse(x - radiusX / 2, y + 3, 2 + bubble / 14), 1.5, PALETTE.mayoShade);
};

export const drawEffect = (ctx: Ctx, effect: Effect, frame: number) => {
  const progress = effect.age / EFFECT_TICKS[effect.type];

  switch (effect.type) {
    case "vanish":
      return drawVanish(ctx, effect, progress, frame);
    case "points":
      return drawPoints(ctx, effect.position, effect.points, progress);
    case "splash":
      return drawBurst(ctx, effect.position, SHOT_HEIGHT * (1 - progress), [SPLAT_COLORS[effect.splat]], 7, 26, progress);
    case "blast":
      return drawBlast(ctx, effect.position, effect.radius, progress);
    case "slam":
      return drawSlam(ctx, effect.position, effect.radius, progress);
    case "sauceBurst":
      return drawSauceBurst(ctx, effect.position, effect.radius, progress);
    case "pushStreaks":
      return drawPushStreaks(ctx, effect.positionBeforePush, effect.position, progress);
    case "sparkle":
      return drawSparkle(ctx, effect.position, effect.kind, progress);
    case "wave":
      return drawWaveBanner(ctx, effect.wave, effect.age, progress);
    case "boss":
      return drawBossBanner(ctx, effect.bosses, effect.age, progress);
    case "shedding":
      return drawShedding(ctx, effect.position, progress);
    case "peel":
      return drawBurst(ctx, effect.position, 40, [PALETTE.onion, PALETTE.onionPurple], 11, 70, progress);
    case "dust":
      return drawDust(ctx, effect.position, progress);
    case "shake":
      return;
  }
};

export const drawCrosshair = (ctx: Ctx, { x, y }: Point, frame: number) => {
  const radius = 13 + Math.sin(frame * 0.12) * 1.5;
  const marks = new Path2D(`M${x - radius - 7} ${y}h11M${x + radius - 4} ${y}h11M${x} ${y - radius - 7}v11M${x} ${y + radius - 4}v11`);
  strokeShape(ctx, ellipse(x, y, radius), 6);
  strokeShape(ctx, marks, 6);
  strokeShape(ctx, ellipse(x, y, radius), 2.5, PALETTE.paper);
  strokeShape(ctx, marks, 2.5, PALETTE.paper);
  drawShape(ctx, ellipse(x, y, 3), PALETTE.ketchup, 2);
};

// Un grain éclaté : quatre boules blanches et son germe jaune, qui tournoient.
const drawPopcorn = (ctx: Ctx, shot: Shot, frame: number) => {
  const floor = toView(shot.position);
  fillShape(ctx, ellipse(floor.x, floor.y, 10, 4.5), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(frame * 0.25 + shot.id);
    },
    () => {
      drawBlob(ctx, [ellipse(-6, -3, 7), ellipse(5, -6, 7), ellipse(7, 5, 6.5), ellipse(-4, 6, 6.5)], PALETTE.white, LINE);
      fillShape(ctx, ellipse(1, 1, 4, 3, 0.6), PALETTE.corn);
    },
  );
};

// Un pépin dans sa pulpe, pointe en arrière.
const drawSeed = (ctx: Ctx, shot: Shot, frame: number) => {
  const { floor, angle } = headingOf(shot);
  fillShape(ctx, ellipse(floor.x, floor.y, 9, 4), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(angle);
    },
    () => {
      const wobble = Math.sin(frame * 0.8 + shot.id) * 2;
      fillShape(ctx, ellipse(0, 0, 16), "rgba(255, 251, 239, 0.55)");
      drawBlob(ctx, [ellipse(0, 0, 11), ellipse(-13, wobble, 5), ellipse(-22, -wobble, 3)], PALETTE.tomato, LINE);
      drawShape(ctx, new Path2D("M7 0Q3 -7 -6 0Q3 7 7 0Z"), PALETTE.seed, 1.5);
    },
  );
};

const ENEMY_SHOTS: Record<EnemyShot["kind"], (ctx: Ctx, shot: Shot, frame: number, spriteCache: SpriteCache) => void> = {
  kernel: (ctx, shot, frame) => drawKernel(ctx, shot, frame),
  popcorn: drawPopcorn,
  floret: (ctx, shot, frame, spriteCache) => drawFloretShot(ctx, spriteCache, "floret", shot, frame),
  crown: (ctx, shot, frame, spriteCache) => drawFloretShot(ctx, spriteCache, "crown", shot, frame),
  smallFloret: (ctx, shot, frame, spriteCache) => drawFloretShot(ctx, spriteCache, "smallFloret", shot, frame),
  leaf: (ctx, shot, frame) => drawLeafBall(ctx, shot, frame),
  bitterLeaf: (ctx, shot, frame) => drawBitterLeaf(ctx, shot, frame),
  seed: drawSeed,
  fireBall: (ctx, shot, frame, spriteCache) => drawFireBall(ctx, spriteCache, shot, frame),
};

type FloretShotKind = "floret" | "crown" | "smallFloret";

interface FloretShotLook {
  /** En pixels de la vue : tout le dessin tient dans le halo. */
  haloRadius: number;
  color: string;
  lumps: { x: number; y: number; radius: number }[];
  isAngry: boolean;
}

// La couronne a plus de boules que le fleuron et un visage rageur, le petit fleuron est plus clair.
const FLORET_SHOT_LOOKS: Record<FloretShotKind, FloretShotLook> = {
  floret: { haloRadius: 23, color: PALETTE.broccoli, lumps: [{ x: -8, y: -2, radius: 9 }, { x: 8, y: -2, radius: 9 }, { x: 0, y: -10, radius: 10 }], isAngry: false },
  crown: {
    haloRadius: 35,
    color: PALETTE.broccoli,
    lumps: [{ x: -18, y: -2, radius: 12 }, { x: 18, y: -2, radius: 12 }, { x: -10, y: -16, radius: 13 }, { x: 10, y: -16, radius: 13 }, { x: 0, y: -4, radius: 16 }],
    isAngry: true,
  },
  smallFloret: { haloRadius: 15, color: PALETTE.broccoliLight, lumps: [{ x: -4, y: -4, radius: 6.5 }, { x: 4, y: -4, radius: 6.5 }], isAngry: false },
};
// Un fleuron en vol tourne d'un huitième de tour toutes les quatre images : huit dessins gardés suffisent.
const FLORET_ORIENTATION_COUNT = 8;
const FRAMES_PER_FLORET_ORIENTATION = 4;

// L'image est gardée : une couronne éclate en huit morceaux, et ils se ressemblent tous.
const drawFloretShot = (ctx: Ctx, spriteCache: SpriteCache, kind: FloretShotKind, { position }: Shot, frame: number) => {
  const look = FLORET_SHOT_LOOKS[kind];
  const orientation = Math.floor(frame / FRAMES_PER_FLORET_ORIENTATION) % FLORET_ORIENTATION_COUNT;
  const reach = look.haloRadius + LINE;
  const box = { left: -reach, right: reach, top: -SHOT_HEIGHT - reach, bottom: reach / 2 };
  const paint = (spriteCtx: Ctx) => paintFloretShot(spriteCtx, look, orientation);
  const { x, y } = toView(position);

  spriteCache.draw(ctx, { key: `${kind} ${orientation}`, standInGroup: kind, box, paint }, { x, y, isMirrored: false });
};

const paintFloretShot = (ctx: Ctx, { haloRadius, color, lumps, isAngry }: FloretShotLook, orientation: number) => {
  fillShape(ctx, ellipse(0, 0, haloRadius * 0.6, haloRadius * 0.27), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(0, -SHOT_HEIGHT);
      ctx.rotate((orientation / FLORET_ORIENTATION_COUNT) * 2 * Math.PI);
    },
    () => {
      fillShape(ctx, ellipse(0, 0, haloRadius), "rgba(255, 251, 239, 0.55)");
      const stem = haloRadius * 0.65;
      drawShape(ctx, polygon([{ x: -stem / 3, y: -2 }, { x: stem / 3, y: -2 }, { x: stem / 4, y: stem }, { x: -stem / 4, y: stem }]), PALETTE.stem, LINE);
      drawBlob(ctx, lumps.map(({ x, y, radius }) => ellipse(x, y, radius)), color, LINE);
      if (isAngry) {
        [-1, 1].forEach((side) => {
          fillShape(ctx, ellipse(side * 8, -5, 5), PALETTE.white);
          fillShape(ctx, ellipse(side * 7, -4, 2.5), INK);
          strokeShape(ctx, new Path2D(`M${side * 15} -15L${side * 3} -9`), 3.5);
        });
      }
    },
  );
};

// Une boule de feu en vol est gardée dans seize sens, avec deux queues entre lesquelles elle vacille.
const FIRE_BALL_HEADING_COUNT = 16;
const FRAMES_PER_FIRE_BALL_FLICKER = 6;
// Des langues pointues derrière un cœur rond : la silhouette ne ressemble pas aux gouttes rondes du pépin.
const FIRE_BALL_TAILS = [
  "M13 0C13 -9 5 -12 -3 -10L-25 -13L-15 -4L-33 0L-15 4L-25 13L-3 10C5 12 13 9 13 0Z",
  "M13 0C13 -9 5 -12 -3 -10L-33 -9L-17 -3L-24 2L-12 5L-30 12L-3 10C5 12 13 9 13 0Z",
];
const FIRE_BALL_INNER_FLAME = "M10 0C10 -6 4 -8 -2 -6L-19 -2L-9 0L-19 5L-2 6C4 8 10 6 10 0Z";
// La queue la plus longue, à partir du centre de la boule.
const FIRE_BALL_REACH = 34;

const drawFireBall = (ctx: Ctx, spriteCache: SpriteCache, shot: Shot, frame: number) => {
  const { floor, angle } = headingOf(shot);
  const turns = angle / (2 * Math.PI);
  const headingIndex = (Math.round(turns * FIRE_BALL_HEADING_COUNT) + FIRE_BALL_HEADING_COUNT) % FIRE_BALL_HEADING_COUNT;
  // Deux boules voisines ne vacillent pas ensemble.
  const tailIndex = Math.floor((frame + shot.id * 5) / FRAMES_PER_FIRE_BALL_FLICKER) % FIRE_BALL_TAILS.length;
  const reach = FIRE_BALL_REACH + LINE;
  const box = { left: -reach, right: reach, top: -SHOT_HEIGHT - reach, bottom: reach };
  const paint = (spriteCtx: Ctx) => paintFireBall(spriteCtx, headingIndex, FIRE_BALL_TAILS[tailIndex]);

  spriteCache.draw(ctx, { key: `fireBall ${headingIndex} ${tailIndex}`, standInGroup: "fireBall", box, paint }, { ...floor, isMirrored: false });
};

const paintFireBall = (ctx: Ctx, headingIndex: number, tail: string) => {
  fillShape(ctx, ellipse(0, 0, 10, 4.5), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(0, -SHOT_HEIGHT);
      ctx.rotate((headingIndex / FIRE_BALL_HEADING_COUNT) * 2 * Math.PI);
    },
    () => {
      fillShape(ctx, ellipse(0, 0, 18), "rgba(255, 251, 239, 0.55)");
      drawShape(ctx, new Path2D(tail), PALETTE.chiliHot, LINE);
      fillShape(ctx, new Path2D(FIRE_BALL_INNER_FLAME), PALETTE.samurai);
      fillShape(ctx, ellipse(3, 0, 5), PALETTE.flame);
    },
  );
};

// Une feuille de chicon qui tournoie, pâle et pointue, au bout vert.
const drawBitterLeaf = (ctx: Ctx, shot: Shot, frame: number) => {
  const floor = toView(shot.position);
  fillShape(ctx, ellipse(floor.x, floor.y, 11, 5), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(frame * 0.3 + shot.id);
    },
    () => {
      fillShape(ctx, ellipse(0, 0, 20), "rgba(255, 251, 239, 0.55)");
      drawShape(ctx, new Path2D("M-18 0Q-6 -13 18 0Q-6 13 -18 0Z"), PALETTE.chicon, LINE);
      drawShape(ctx, new Path2D("M4 -5Q12 -4 18 0Q12 4 4 5Q10 0 4 -5Z"), PALETTE.chiconTip, 1.5);
      strokeShape(ctx, new Path2D("M-14 0H6"), 2, PALETTE.chiconShade);
    },
  );
};

/** Le point du sol sous un tir et la direction où il file, sur le dessin. */
const headingOf = ({ position, velocity }: Shot) => {
  const floor = toView(position);
  const ahead = toView({ x: position.x + velocity.x, y: position.y + velocity.y });

  return { floor, angle: Math.atan2(ahead.y - floor.y, ahead.x - floor.x) };
};

const drawKernel = (ctx: Ctx, { id, position }: Shot, frame: number) => {
  const floor = toView(position);
  fillShape(ctx, ellipse(floor.x, floor.y, 9, 4), SHADOW);

  withTransform(
    ctx,
    () => {
      ctx.translate(floor.x, floor.y - SHOT_HEIGHT);
      ctx.rotate(frame * 0.25 + id);
    },
    () => {
      fillShape(ctx, ellipse(0, 0, 15), "rgba(255, 251, 239, 0.55)");
      drawShape(ctx, new Path2D("M-8 -6Q0 -13 8 -6Q11 4 0 11Q-11 4 -8 -6Z"), PALETTE.corn, LINE);
      fillShape(ctx, ellipse(-2, -3, 3), PALETTE.paper);
    },
  );
};

// Un petit chou rageur : deux feuilles qui l'enveloppent, des yeux méchants, des gouttes de sève derrière.
const drawLeafBall = (ctx: Ctx, shot: Shot, frame: number) => {
  const { id } = shot;
  const { floor, angle } = headingOf(shot);
  fillShape(ctx, ellipse(floor.x, floor.y, 13, 6), SHADOW);

  withTransform(
    ctx,
    () => ctx.translate(floor.x, floor.y - SHOT_HEIGHT),
    () => {
      [22, 31].forEach((distance, index) => {
        const trail = { x: -Math.cos(angle) * distance, y: -Math.sin(angle) * distance };
        drawShape(ctx, ellipse(trail.x, trail.y, 4.5 - index * 1.5), PALETTE.sproutLight, 2);
      });
      ctx.rotate(Math.sin(frame * 0.3 + id) * 0.35);
      fillShape(ctx, ellipse(0, 0, 22), "rgba(255, 251, 239, 0.55)");
      drawShape(ctx, new Path2D("M-4 -13Q-12 -27 2 -26Q4 -19 2 -13Z"), PALETTE.sproutLight, LINE);
      drawShape(ctx, ellipse(0, 0, 15), PALETTE.sprout, LINE);
      drawShape(ctx, new Path2D("M-15 -2Q-14 15 3 15Q-6 6 -7 -10Z"), PALETTE.sproutLight, LINE);
      drawShape(ctx, new Path2D("M15 -2Q14 15 -3 15Q6 6 7 -10Z"), PALETTE.sproutLight, LINE);
      [-1, 1].forEach((side) => {
        fillShape(ctx, ellipse(side * 4.5, -1, 3.2), PALETTE.gold);
        fillShape(ctx, ellipse(side * 4, -0.5, 1.5), INK);
      });
      strokeShape(ctx, new Path2D("M-10 -8L-1 -3M10 -8L1 -3"), 3);
      strokeShape(ctx, new Path2D("M-4 8q4 -4 8 0"), 2);
    },
  );
};

// Un trait en pointillés qui avance vers sa pointe : il laisse le temps de s'écarter.
const drawDashAim = (ctx: Ctx, from: Point, to: Point, frame: number) => {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);

  withTransform(
    ctx,
    () => ctx.setLineDash([18, 12]),
    () => {
      ctx.lineDashOffset = -frame * 3;
      strokeShape(ctx, new Path2D(`M${from.x} ${from.y}L${to.x} ${to.y}`), 6, PALETTE.ketchup);
    },
  );
  withTransform(
    ctx,
    () => {
      ctx.translate(to.x, to.y);
      ctx.rotate(angle);
    },
    () => drawShape(ctx, polygon([{ x: 16, y: 0 }, { x: -6, y: -12 }, { x: -6, y: 12 }]), PALETTE.ketchup, 2.5),
  );
};

const drawTarget = (ctx: Ctx, target: Point, blastRadius: number, frame: number) => {
  const { x, y } = toView(target);
  const width = blastRadius * FLOOR_RADIUS * (0.94 + Math.sin(frame * 0.3) * 0.04);

  withTransform(
    ctx,
    () => ctx.setLineDash([12, 9]),
    () => {
      ctx.lineDashOffset = -frame;
      strokeShape(ctx, ellipse(x, y, width, width / 2), 3, PALETTE.ketchup);
    },
  );
};

// Compté en ticks de la partie, et non en images : le clignotement s'arrête avec elle.
const isBlinkedOut = (ticksLeft: number): boolean =>
  ticksLeft < DROPS.blinkingTicks && Math.floor(ticksLeft / TICKS_PER_BLINK_STATE) % 2 === 1;

const drawFriesBox = (ctx: Ctx, x: number, y: number) => {
  [-9, -2, 5].forEach((offset, index) => drawShape(ctx, roundedBox(x + offset - 1, y - 34 + (index % 2) * 5, 7, 22, 2), PALETTE.fry, LINE));
  drawShape(ctx, polygon([{ x: x - 15, y: y - 20 }, { x: x + 15, y: y - 20 }, { x: x + 10, y }, { x: x - 10, y }]), PALETTE.ketchup, LINE);
  strokeShape(ctx, new Path2D(`M${x - 6} ${y - 10}q6 6 12 0`), 2.5, PALETTE.page);
};

// Le pot et la bouteille font la mine : la mayonnaise se régale, la samouraï est prête à en découdre.
const drawMayoJar = (ctx: Ctx, x: number, y: number, tilt: number, time: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(tilt);
    },
    () => {
      drawShape(ctx, roundedBox(-17, -36, 34, 36, 10), PALETTE.mayo, LINE);
      drawShape(ctx, roundedBox(-15, -46, 30, 11, 4), PALETTE.ketchup, LINE);
      drawBlob(ctx, [ellipse(-9, -35, 7, 5), ellipse(-12, -28, 3, 6), ellipse(2, -35, 8, 4)], PALETTE.paper, 1.5);
      const isWinking = time % 90 < 25;
      fillShape(ctx, ellipse(-7, -20, 3), INK);
      if (isWinking) {
        strokeShape(ctx, new Path2D("M3 -20q4 -4 8 0"), LINE);
      } else {
        fillShape(ctx, ellipse(7, -20, 3), INK);
      }
      drawShape(ctx, new Path2D("M-8 -13q8 10 16 0z"), PALETTE.ketchup, 2);
      drawShape(ctx, new Path2D("M0 -10q1 9 6 6q3 -3 0 -7z"), PALETTE.cheek, 1.5);
    },
  );
};

const drawSamuraiBottle = (ctx: Ctx, x: number, y: number, tilt: number, time: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(tilt);
    },
    () => {
      drawShape(ctx, new Path2D("M-5 -52h10l2 8h-14z"), PALETTE.block, LINE);
      drawShape(ctx, roundedBox(-14, -45, 28, 45, 10), PALETTE.samurai, LINE);
      // Le bandeau, avec ses deux pans qui volent.
      const flap = Math.sin(time * 0.2) * 4;
      drawShape(ctx, new Path2D(`M13 -36q12 ${-6 + flap} 20 ${-2 + flap}l-3 6q-8 -3 -17 2zM13 -34q10 4 16 ${12 - flap}l-7 2q-3 -6 -10 -8z`), PALETTE.ink, 1.5);
      drawShape(ctx, roundedBox(-15, -38, 30, 8, 3), PALETTE.paper, LINE);
      fillShape(ctx, ellipse(0, -34, 3), PALETTE.ketchup);
      strokeShape(ctx, new Path2D("M-11 -27l8 4M11 -27l-8 4"), 3);
      fillShape(ctx, ellipse(-6, -19, 2.8), INK);
      fillShape(ctx, ellipse(6, -19, 2.8), INK);
      drawShape(ctx, new Path2D("M-8 -8q8 -7 16 0q-8 3 -16 0z"), PALETTE.paper, 2);
    },
  );
};

const paintPuddle = (ctx: Ctx, shapeIndex: number, radiusX: number) => {
  const splashes = Array.from({ length: 5 }, (_, index) => {
    const angle = noise(shapeIndex, index) * 2 * Math.PI;
    const sizeRatio = noise(index, shapeIndex);
    const splashRadiusX = SMALLEST_SPLASH.radiusX + sizeRatio * (LARGEST_SPLASH.radiusX - SMALLEST_SPLASH.radiusX);
    const splashRadiusY = SMALLEST_SPLASH.radiusY + sizeRatio * (LARGEST_SPLASH.radiusY - SMALLEST_SPLASH.radiusY);

    return ellipse(Math.cos(angle) * radiusX, (Math.sin(angle) * radiusX) / 2, splashRadiusX, splashRadiusY);
  });
  drawBlob(ctx, [ellipse(0, 0, radiusX, radiusX / 2), ...splashes], PALETTE.mayo, LINE);
};

const puddleBox = (radiusX: number): SpriteBox => {
  const halfWidth = Math.ceil(radiusX + LARGEST_SPLASH.radiusX + LINE);
  const halfHeight = Math.ceil(radiusX / 2 + LARGEST_SPLASH.radiusY + LINE);

  return { left: -halfWidth, right: halfWidth, top: -halfHeight, bottom: halfHeight };
};

// Le légume battu tourne sur lui-même en rétrécissant, puis éclate en morceaux.
const drawVanish = (ctx: Ctx, { position, kind, age }: Extract<Effect, { type: "vanish" }>, progress: number, frame: number) => {
  const { x, y } = toView(position);
  const spin = Math.min(1, age / 14);
  if (spin < 1) {
    withTransform(
      ctx,
      () => {
        ctx.translate(x, y - spin * 34);
        ctx.rotate(spin * 2.4);
        ctx.scale(1 - spin * 0.7, 1 - spin * 0.7);
      },
      () => drawVegetable(ctx, kind, { x: 0, y: 0, face: "hurt", facing: 1, frame, seed: 0, isWalking: false, isStuck: false, isSwollen: true, lostLayers: ONION_LAYERS.count - 1, isThrowing: false }),
    );
    return;
  }

  const burst = (progress - 0.35) / 0.65;
  const { isBoss } = ENEMIES[kind];
  drawPuffs(ctx, x, y - 30, burst, isBoss ? 120 : 40);
  drawBurst(ctx, position, 34, [DEBRIS_COLORS[kind], PALETTE.leafLight], isBoss ? 30 : 9, isBoss ? 150 : 50, burst);
  if (isBoss) {
    // Le type d'un légume dont le réglage dit qu'il est un boss.
    drawShout(ctx, i18n.t(BOSS_TEXT_KEYS[kind as BossKind].fallKey), x, y - 130 - burst * 30, 40, 1 - burst * burst, PALETTE.page);
  }
};

const drawPoints = (ctx: Ctx, position: Point, points: number, progress: number) => {
  const { x, y } = toView(position, 76 + progress * 34);
  drawShout(ctx, `+${points}`, x, y, 26, 1 - progress * progress, PALETTE.page);
};

// Des morceaux qui giclent autour d'un point et retombent.
const drawBurst = (ctx: Ctx, position: Point, height: number, colors: string[], pieces: number, reach: number, progress: number) => {
  const { x, y } = toView(position, height);

  for (let index = 0; index < pieces; index++) {
    const angle = (index / pieces) * 2 * Math.PI + noise(index, position.x);
    const distance = reach * (0.4 + noise(position.y, index) * 0.8) * progress;
    const fall = 40 * progress * progress - 46 * Math.sin(progress * Math.PI) * noise(index, 7);
    const size = (1 - progress) * (4 + noise(index, 9) * 4) + 1;
    drawShape(ctx, ellipse(x + Math.cos(angle) * distance, y + (Math.sin(angle) * distance) / 2 + fall, size), colors[index % colors.length], 2);
  }
};

// La part de l'avertissement déjà écoulée, de l'accroupissement à la retombée.
const warnedShare = (jump: Extract<Jump, { phase: "crouching" | "airborne" }>, { crouchTicks, airTicks }: JumpPower) => {
  const ticksLeft = jump.phase === "crouching" ? jump.ticksLeft + airTicks : jump.ticksLeft;

  return 1 - ticksLeft / (crouchTicks + airTicks);
};

// La retombée du boss : une onde au sol jusqu'au bord du souffle, et de la poussière.
const drawSlam = (ctx: Ctx, position: Point, radius: number, progress: number) => {
  const { x, y } = toView(position);
  const width = radius * FLOOR_RADIUS * Math.min(1, progress * 3);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 1 - progress;
    },
    () => {
      strokeShape(ctx, ellipse(x, y, width, width / 2), 22);
      strokeShape(ctx, ellipse(x, y, width, width / 2), 14, PALETTE.paper);
      strokeShape(ctx, ellipse(x, y, width * 0.65, width * 0.325), 8, PALETTE.sproutLight);
    },
  );
  drawPuffs(ctx, x, y - 20, progress, width);
  drawShout(ctx, i18n.t("game.shouts.bossSlam"), x, y - 120 - progress * 20, 46 * Math.min(1, progress * 5), 1 - progress * progress);
};

const drawBlast = (ctx: Ctx, position: Point, radius: number, progress: number) => {
  const { x, y } = toView(position);
  const width = radius * FLOOR_RADIUS * Math.min(1, progress * 2.5);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 1 - progress;
    },
    () => {
      fillShape(ctx, ellipse(x, y, width, width / 2), "rgba(255, 122, 92, 0.6)");
      strokeShape(ctx, ellipse(x, y, width, width / 2), 7, PALETTE.paper);
      drawShape(ctx, star(x, y - 26, 30 + width * 0.5, progress * 1.5), PALETTE.page, 4);
      drawShape(ctx, star(x, y - 26, 18 + width * 0.28, -progress * 2), PALETTE.ketchupLight, 3);
    },
  );
  drawBurst(ctx, position, 30, INGREDIENT_COLORS, 16, radius * FLOOR_RADIUS * 1.2, progress);
  drawPuffs(ctx, x, y - 20, progress, width);
  drawShout(ctx, i18n.t("game.shouts.burgerBlast"), x, y - 80 - progress * 20, 38 * Math.min(1, progress * 5), 1 - progress * progress);
};

// Une flaque qui s'étend jusqu'au bord de l'éclat, et des morceaux qui giclent.
const drawSauceBurst = (ctx: Ctx, position: Point, radius: number, progress: number) => {
  const { x, y } = toView(position);
  const width = radius * FLOOR_RADIUS * Math.min(1, progress * 4);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 1 - progress;
    },
    () => {
      fillShape(ctx, ellipse(x, y, width, width / 2), "rgba(255, 241, 168, 0.65)");
      strokeShape(ctx, ellipse(x, y, width, width / 2), 9);
      strokeShape(ctx, ellipse(x, y, width, width / 2), 5, PALETTE.ketchup);
    },
  );
  drawBurst(ctx, position, SHOT_HEIGHT, FRICADELLE_SPECIALE_COLORS, 14, radius * FLOOR_RADIUS, progress);
};

// Des traits de vitesse derrière le légume, de son ancienne place à la nouvelle, et la poussière qu'il lève.
const drawPushStreaks = (ctx: Ctx, positionBeforePush: Point, position: Point, progress: number) => {
  const start = toView(positionBeforePush, PUSH_STREAKS_HEIGHT);
  const end = toView(position, PUSH_STREAKS_HEIGHT);

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 1 - progress;
    },
    () =>
      [-14, 0, 14].forEach((offset) => {
        const streak = new Path2D(`M${start.x} ${start.y + offset}L${end.x} ${end.y + offset}`);
        strokeShape(ctx, streak, 8);
        strokeShape(ctx, streak, 4, PALETTE.paper);
      }),
  );
  drawDust(ctx, positionBeforePush, progress);
};

const drawSparkle = (ctx: Ctx, position: Point, kind: DropKind, progress: number) => {
  const { x, y } = toView(position, 30);
  const shout = PICKUP_SHOUTS[kind];
  if (shout !== null) {
    drawShout(ctx, i18n.t(shout.textKey), x, y - 100 - progress * 24, 34 * Math.min(1, progress * 6), 1 - progress * progress, shout.color);
  }

  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * 2 * Math.PI;
    const reach = 18 + progress * 34;
    drawShape(ctx, star(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.6 - progress * 24, 9 * (1 - progress), progress * 3), PALETTE.page, 2);
  }
};

// What the banner says of an enemy at its first wave. The boss has its own banner.
const NEWCOMER_TEXT_KEYS = {
  carrot: "game.newcomers.carrot",
  broccoli: "game.newcomers.broccoli",
  corn: "game.newcomers.corn",
  tomato: "game.newcomers.tomato",
  peapod: "game.newcomers.peapod",
  chili: "game.newcomers.chili",
  onion: "game.newcomers.onion",
  mushroom: "game.newcomers.mushroom",
  garlic: "game.newcomers.garlic",
} as const satisfies Record<keyof typeof WAVES.enemies, ParseKeys>;

const drawWaveBanner = (ctx: Ctx, wave: number, age: number, progress: number) => {
  drawRibbon(ctx, i18n.t("game.waveBanner", { wave }), 142, age, progress);

  const newcomerKey = newcomerKeyOf(wave);
  if (newcomerKey) {
    drawNewcomerLabel(ctx, i18n.t(newcomerKey), ribbonY(age, progress) + 52);
  }
};

const newcomerKeyOf = (wave: number) => {
  const kinds = Object.keys(NEWCOMER_TEXT_KEYS) as (keyof typeof NEWCOMER_TEXT_KEYS)[];
  const kind = kinds.find((each) => WAVES.enemies[each].firstWave === wave);

  return kind && NEWCOMER_TEXT_KEYS[kind];
};

// Une étiquette sous le ruban de la vague.
const drawNewcomerLabel = (ctx: Ctx, text: string, y: number) => {
  const x = VIEW.width / 2;
  drawShape(ctx, roundedBox(x - 170, y - 20, 340, 40, 10), PALETTE.page, 3);
  ctx.fillStyle = INK;
  ctx.font = '26px "Lilita One", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1, 320);
};

// Plus large et par-dessus la bannière de la vague : le boss se présente.
const drawBossBanner = (ctx: Ctx, bosses: BossKind[], age: number, progress: number) =>
  drawRibbon(ctx, i18n.t(arrivalKeyOf(bosses)), bosses.length > 1 ? 290 : 230, age, progress);

// Les feuilles du Baron volent tout autour de lui.
const drawShedding = (ctx: Ctx, position: Point, progress: number) => {
  drawBurst(ctx, position, 60, [PALETTE.chicon, PALETTE.chiconLeaf, PALETTE.chiconShade], 18, 170, progress);
  const { x, y } = toView(position, 170);
  drawShout(ctx, i18n.t("game.shouts.shedding"), x, y - progress * 20, 34, 1 - progress * progress, PALETTE.page);
};

// La bannière arrive vite, reste, puis repart vers le haut.
const ribbonY = (age: number, progress: number) => {
  const arrival = Math.min(1, age / 14);
  const departure = Math.max(0, (progress - 0.8) / 0.2);

  return -60 + arrival * 122 - departure * 130;
};

const drawRibbon = (ctx: Ctx, text: string, halfWidth: number, age: number, progress: number) => {
  const y = ribbonY(age, progress);
  const x = VIEW.width / 2;

  [-1, 1].forEach((side) => {
    const tip = x + side * (halfWidth + 48);
    const fold = x + side * (halfWidth - 17);
    const notch = { x: x + side * (halfWidth + 23), y: y + 6 };
    drawShape(ctx, polygon([{ x: tip, y: y - 24 }, { x: fold, y: y - 24 }, { x: fold, y: y + 36 }, { x: tip, y: y + 36 }, notch]), PALETTE.ribbonTail, 3);
  });
  drawShape(ctx, roundedBox(x - halfWidth, y - 36, 2 * halfWidth, 60, 12), PALETTE.ketchup, 3);
  drawShout(ctx, text, x, y - 4, 38, 1);
};

const drawPuffs = (ctx: Ctx, x: number, y: number, progress: number, spread: number) => {
  const puffs = Array.from({ length: 5 }, (_, index) => {
    const angle = (index / 5) * 2 * Math.PI;

    return ellipse(x + Math.cos(angle) * spread * progress, y + Math.sin(angle) * spread * 0.6 * progress, 17 * (1 - progress) + 2);
  });

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 1 - progress;
    },
    () => drawBlob(ctx, puffs, PALETTE.paper, 2),
  );
};

// Deux nuages au ras du sol, qui gonflent et s'effacent.
const drawDust = (ctx: Ctx, position: Point, progress: number) => {
  const { x, y } = toView(position);
  const size = 6 + progress * 12;

  withTransform(
    ctx,
    () => {
      ctx.globalAlpha = 0.85 * (1 - progress);
    },
    () => drawBlob(ctx, [ellipse(x - 9, y - 4 - progress * 10, size), ellipse(x + 10, y - 2 - progress * 6, size * 0.75)], PALETTE.paper, 2),
  );
};

const drawShout = (ctx: Ctx, text: string, x: number, y: number, size: number, opacity: number, color: string = PALETTE.paper) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.rotate(-0.08);
      ctx.globalAlpha = opacity;
    },
    () => {
      ctx.font = `${Math.max(1, size)}px "Lilita One", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(4, size / 5);
      ctx.strokeStyle = PALETTE.ink;
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
    },
  );
};
