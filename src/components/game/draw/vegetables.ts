import { EnemyKind } from "../../../game";
import { EnemyFace } from "../scene";
import { KeptDrawing, SpriteBox, SpriteCache } from "./spriteCache";
import { Ctx, drawBlob, drawLimb, drawShape, ellipse, fillShape, INK, PALETTE, star, strokeShape, withTransform, SHADOW } from "./pen";

export interface VegetablePose {
  x: number;
  y: number;
  face: EnemyFace;
  facing: 1 | -1;
  frame: number;
  /** Décale les mouvements d'un ennemi à l'autre. */
  seed: number;
  isWalking: boolean;
  /** La mayonnaise colle aux pieds : les jambes traînent. */
  isStuck: boolean;
  /** La tomate blessée gonfle avant d'éclater. */
  isSwollen: boolean;
  /** Les couches que l'oignon a perdues. */
  lostLayers: number;
  /** Le brocoli soulève un fleuron de sa tête : il va le lancer. */
  isThrowing: boolean;
  /** La hauteur du légume qui saute, en pixels : son ombre reste au sol. */
  lift?: number;
  /** De 0 à 1, à quel point il s'écrase, à l'élan comme à la retombée. */
  squash?: number;
}

interface Vegetable {
  scale: number;
  /** La place de son dessin autour de ses pieds, toutes poses confondues. */
  box: SpriteBox;
  shadowWidth: number;
  /** La vitesse des jambes. */
  pace: number;
  draw: (ctx: Ctx, pose: VegetablePose, stride: number) => void;
}

const STUCK_PACE_FACTOR = 0.35;
// Tous les mouvements d'un légume se répètent au bout de cette durée, en ticks : ses poses sont en nombre fini.
const LOOP_TICKS = 60;
// Une pose gardée sert deux ticks : les légumes s'animent à trente poses par seconde.
const TICKS_PER_POSE = 2;
// Les cycles des vapeurs et des larmes sont des parts entières de la boucle : sinon ils sauteraient quand elle recommence.
const CHILI_STEAM_CYCLE = LOOP_TICKS / 2;
const TEAR_FALL_CYCLE = LOOP_TICKS / 3;
const BOSS_STEAM_CYCLE = LOOP_TICKS / 3;
// À cette hauteur, l'ombre disparaît : un saut n'y monte pas.
const LIFT_WITHOUT_SHADOW = 500;

// Les pieds d'un légume sont en (0, 0).
export const drawVegetable = (ctx: Ctx, kind: EnemyKind, pose: VegetablePose) => {
  const { scale, shadowWidth, pace, draw } = VEGETABLES[kind];
  const time = timeOf(pose);
  const stepSpeed = loopingSpeed(pace * (pose.isStuck ? STUCK_PACE_FACTOR : 1));
  const stride = pose.isWalking ? Math.sin(time * stepSpeed) : 0;
  const hop = pose.isWalking && !pose.isStuck ? Math.abs(Math.cos(time * stepSpeed)) * 12 : 0;
  const breath = loopingSine(time, 0.09) * 0.028;
  const recoil = pose.face === "hurt" ? 0.16 : 0;
  const shiver = pose.face === "charging" || pose.face === "hurt" ? loopingSine(time, 2.4) * 5 : 0;
  const { lift = 0, squash = 0 } = pose;

  withTransform(
    ctx,
    () => {
      ctx.translate(pose.x, pose.y);
      const liftedShadowWidth = shadowWidth * (1 - lift / LIFT_WITHOUT_SHADOW);
      fillShape(ctx, ellipse(0, 0, liftedShadowWidth, liftedShadowWidth / 3), SHADOW);
      ctx.translate(0, -lift);
      ctx.scale(scale * pose.facing * (1 + squash * 0.22), scale * (1 - squash * 0.28));
    },
    () => {
      drawVegetableLegs(ctx, stride);
      withTransform(
        ctx,
        () => {
          ctx.translate(shiver, -hop);
          ctx.rotate(stride * 0.09 - recoil);
          ctx.scale(1 - breath + recoil / 2, 1 + breath - recoil / 2);
        },
        () => draw(ctx, { ...pose, frame: time }, stride),
      );
    },
  );
};

/** Comme `drawVegetable`, avec une image gardée d'une pose à l'autre : pour une foule. */
export const drawKeptVegetable = (ctx: Ctx, spriteCache: SpriteCache, kind: EnemyKind, pose: VegetablePose) =>
  spriteCache.draw(ctx, keptVegetable(kind, pose), { x: pose.x, y: pose.y, isMirrored: pose.facing === -1 });

const keptVegetable = (kind: EnemyKind, pose: VegetablePose): KeptDrawing => {
  const { face, isWalking, isStuck, isSwollen, lostLayers, isThrowing } = pose;
  const time = timeOf(pose) % LOOP_TICKS;
  const poseTime = time - (time % TICKS_PER_POSE);
  const appearance = [kind, face, isWalking, isStuck, isSwollen, lostLayers, isThrowing].join(" ");
  const key = `${appearance} ${poseTime}`;
  // Le dessin tourné vers la gauche est le miroir de l'autre : une seule image sert aux deux.
  const paint = (spriteCtx: Ctx) => drawVegetable(spriteCtx, kind, { ...pose, x: 0, y: 0, facing: 1, frame: poseTime, seed: 0 });

  return { key, standInGroup: appearance, box: VEGETABLES[kind].box, paint };
};

/** Les poses de la marche de chaque légume, pour les tracer d'avance. */
export const walkingVegetableDrawings = (): KeptDrawing[] => {
  const walking: VegetablePose = { x: 0, y: 0, face: "angry", facing: 1, frame: 0, seed: 0, isWalking: true, isStuck: false, isSwollen: false, lostLayers: 0, isThrowing: false };
  const frames = Array.from({ length: LOOP_TICKS / TICKS_PER_POSE }, (_, index) => index * TICKS_PER_POSE);

  return (Object.keys(VEGETABLES) as EnemyKind[]).flatMap((kind) => frames.map((frame) => keptVegetable(kind, { ...walking, frame })));
};

/** La hauteur du haut du dessin d'un légume, mesurée depuis ses pieds : une marque posée là passe au-dessus de sa tête. */
export const headHeightOf = (kind: EnemyKind): number => -VEGETABLES[kind].box.top;

const timeOf = ({ frame, seed }: VegetablePose): number => frame + seed * 17;

/** La vitesse la plus proche de `speed`, en radians par tick, qui fait un nombre entier de tours par boucle. */
const loopingSpeed = (speed: number): number => {
  const turns = Math.max(1, Math.round((speed * LOOP_TICKS) / (2 * Math.PI)));

  return (turns * 2 * Math.PI) / LOOP_TICKS;
};

/** Le sinus d'un mouvement qui se répète avec la boucle. */
const loopingSine = (time: number, speed: number): number => Math.sin(time * loopingSpeed(speed));

const drawVegetableLegs = (ctx: Ctx, stride: number) => {
  [-1, 1].forEach((side) => {
    const lift = Math.max(0, stride * side) * 24;
    const footX = side * 26 + stride * side * 22;
    drawLimb(ctx, new Path2D(`M${side * 18} -55L${footX} ${-10 - lift}`), PALETTE.woodDark, 13);
    drawShape(ctx, ellipse(footX + 8, -7 - lift, 19, 11), PALETTE.woodDark);
  });
};

const drawFist = (ctx: Ctx, arm: string, hand: { x: number; y: number }, color: string) => {
  drawLimb(ctx, new Path2D(arm), color, 15);
  drawShape(ctx, ellipse(hand.x, hand.y, 19, 17), color);
};

// Les fleurons de la tête, dans l'ordre où le brocoli les lance.
type BroccoliFloret = "left" | "right" | "crown";

interface FloretPlace {
  /** Ses boules : la place et le rayon de chacune. */
  lumps: { x: number; y: number; radius: number }[];
  /** La coupe qu'il laisse sur la tige. */
  stub: { x: number; y: number; tilt: number };
  /** Le décalage du fleuron quand les mains le soulèvent, avant le tir. */
  liftOffset: { x: number; y: number };
  /** Les mains qui le soulèvent, `-1` à gauche et `1` à droite. */
  hands: (1 | -1)[];
}

const BROCCOLI_FLORETS: Record<BroccoliFloret, FloretPlace> = {
  left: {
    lumps: [{ x: -96, y: -168, radius: 40 }, { x: -76, y: -206, radius: 36 }, { x: -58, y: -166, radius: 32 }],
    stub: { x: -38, y: -150, tilt: -0.5 },
    liftOffset: { x: -16, y: -66 },
    hands: [-1],
  },
  right: {
    lumps: [{ x: 96, y: -168, radius: 40 }, { x: 76, y: -206, radius: 36 }, { x: 58, y: -166, radius: 32 }],
    stub: { x: 38, y: -150, tilt: 0.5 },
    liftOffset: { x: 16, y: -66 },
    hands: [1],
  },
  crown: {
    lumps: [{ x: -30, y: -212, radius: 38 }, { x: 2, y: -244, radius: 48 }, { x: 36, y: -212, radius: 38 }, { x: 2, y: -186, radius: 42 }],
    stub: { x: 0, y: -154, tilt: 0 },
    liftOffset: { x: 0, y: -62 },
    hands: [-1, 1],
  },
};

const BOTH_HANDS: FloretPlace["hands"] = [-1, 1];
// La couronne est devant les fleurons de côté.
const FLORET_DRAWING_ORDER: BroccoliFloret[] = ["left", "right", "crown"];
// Le trognon se penche en avant quand il court.
const STALK_LEAN = 0.2;

interface BroccoliStage {
  /** Les fleurons qui restent, le prochain lancé en premier. */
  florets: BroccoliFloret[];
  /** La largeur de la tige, en part de celle du brocoli entier. */
  stemWidth: number;
}

const broccoliDrawing = ({ florets, stemWidth }: BroccoliStage) => (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const lean = florets.length === 0 && pose.isWalking && !pose.isStuck ? STALK_LEAN : 0;

  withTransform(
    ctx,
    () => ctx.rotate(lean),
    () => drawBroccoliBody(ctx, pose, stride, { florets, stemWidth }),
  );
};

const drawBroccoliBody = (ctx: Ctx, pose: VegetablePose, stride: number, { florets, stemWidth }: BroccoliStage) => {
  const swing = stride * 16 + loopingSine(pose.frame, 0.12) * 6;
  const liftedFloret = pose.isThrowing ? florets[0] : undefined;

  withTransform(
    ctx,
    () => ctx.scale(stemWidth, 1),
    () => drawShape(ctx, new Path2D("M-52 -148L52 -148Q46 -88 58 -52Q0 -28 -58 -52Q-46 -88 -52 -148Z"), PALETTE.stem),
  );
  FLORET_DRAWING_ORDER.forEach((floret) => {
    if (!florets.includes(floret) || floret === liftedFloret) {
      drawStub(ctx, BROCCOLI_FLORETS[floret]);
    }
  });
  FLORET_DRAWING_ORDER.filter((floret) => florets.includes(floret) && floret !== liftedFloret).forEach((floret) =>
    drawHeadFloret(ctx, BROCCOLI_FLORETS[floret]),
  );
  drawVegetableFace(ctx, pose, { y: -100, spread: 24 * Math.max(0.85, stemWidth), size: 1 });
  if (liftedFloret !== undefined) {
    drawLiftedFloret(ctx, BROCCOLI_FLORETS[liftedFloret]);
  }

  const restingHands = BOTH_HANDS.filter((side) => liftedFloret === undefined || !BROCCOLI_FLORETS[liftedFloret].hands.includes(side));
  restingHands.forEach((side) => {
    const shoulder = side * 52 * stemWidth;
    const hand = { x: shoulder + side * 41 - swing / 2, y: -112 - side * swing };
    drawFist(ctx, `M${shoulder} -92Q${shoulder + side * 34} -86 ${hand.x} ${hand.y}`, hand, PALETTE.stem);
  });
};

const drawHeadFloret = (ctx: Ctx, { lumps }: FloretPlace) => {
  drawBlob(ctx, lumps.map(({ x, y, radius }) => ellipse(x, y, radius)), PALETTE.broccoli);
  lumps.forEach(({ x, y, radius }) =>
    strokeShape(ctx, new Path2D(`M${x - radius / 2} ${y - radius / 3}q${radius / 4} ${-radius / 2} ${radius / 2 + 6} ${-radius / 4}`), 7, PALETTE.broccoliLight),
  );
};

const drawStub = (ctx: Ctx, { stub: { x, y, tilt } }: FloretPlace) => {
  drawShape(ctx, ellipse(x, y, 19, 10, tilt), PALETTE.stem, 6);
  fillShape(ctx, ellipse(x, y, 9, 4.5, tilt), PALETTE.leafLight);
};

// Le fleuron détaché de la tête, et les mains qui le tiennent par-dessous.
const drawLiftedFloret = (ctx: Ctx, place: FloretPlace) => {
  const { liftOffset, hands, stub } = place;

  withTransform(
    ctx,
    () => ctx.translate(liftOffset.x, liftOffset.y),
    () => drawHeadFloret(ctx, place),
  );
  hands.forEach((side) => {
    const hand = { x: stub.x + liftOffset.x + side * 34, y: stub.y + liftOffset.y - 4 };
    drawFist(ctx, `M${side * 40} -92Q${side * 112} -120 ${hand.x} ${hand.y}`, hand, PALETTE.stem);
  });
};

const drawCarrot = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const sway = loopingSine(pose.frame, 0.2) * 0.14 - stride * 0.1;

  [-0.55, 0.05, 0.6].forEach((tilt, index) => {
    withTransform(
      ctx,
      () => {
        ctx.translate(0, -206);
        ctx.rotate(tilt + sway * (index + 1) * 0.5);
      },
      () => {
        drawShape(ctx, new Path2D("M0 6Q-30 -30 -16 -62Q-2 -82 8 -98Q34 -62 20 -34Q14 -12 0 6Z"), index === 1 ? PALETTE.leafLight : PALETTE.leaf);
        strokeShape(ctx, new Path2D("M0 0Q4 -34 6 -72"), 4.5);
      },
    );
  });

  const body = new Path2D("M-66 -190Q-60 -218 0 -218Q60 -218 66 -190Q58 -122 16 -50Q0 -28 -16 -50Q-58 -122 -66 -190Z");
  drawShape(ctx, body, PALETTE.carrot);
  strokeShape(ctx, new Path2D("M38 -110l-22 6M-46 -126l20 7M-24 -76l18 4M50 -168l-20 2"), 5.5, PALETTE.carrotShade);

  drawVegetableFace(ctx, pose, { y: -164, spread: 25, size: 0.95 });
  drawFist(ctx, `M-46 -124Q-78 -112 ${-72 + stride * 34} ${-92 - stride * 18}`, { x: -72 + stride * 34, y: -92 - stride * 18 }, PALETTE.carrot);
  drawFist(ctx, `M46 -124Q80 -112 ${76 - stride * 34} ${-92 + stride * 18}`, { x: 76 - stride * 34, y: -92 + stride * 18 }, PALETTE.carrot);
};

const COB = "M-60 -100Q-66 -228 0 -250Q66 -228 60 -100Q52 -48 0 -46Q-52 -48 -60 -100Z";

const drawCorn = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const flap = loopingSine(pose.frame, 0.13) * 8 + stride * 10;

  // La barbe du maïs, au sommet.
  strokeShape(ctx, new Path2D(`M-6 -246q-20 -30 -44 ${-24 + flap / 2}M2 -250q0 -36 ${18 + flap} -46M8 -244q28 -22 48 ${-8 - flap / 2}`), 14);
  strokeShape(ctx, new Path2D(`M-6 -246q-20 -30 -44 ${-24 + flap / 2}M2 -250q0 -36 ${18 + flap} -46M8 -244q28 -22 48 ${-8 - flap / 2}`), 5, PALETTE.bun);

  drawShape(ctx, new Path2D(COB), pose.face === "charging" ? "#FFB53A" : PALETTE.corn);
  withTransform(
    ctx,
    () => ctx.clip(new Path2D(COB)),
    () => {
      strokeShape(ctx, new Path2D("M-30 -260Q-42 -150 -28 -40M0 -260V-40M30 -260Q42 -150 28 -40"), 4, PALETTE.cornShade);
      strokeShape(ctx, new Path2D("M-70 -214q70 16 140 0M-70 -186q70 16 140 0M-70 -90q70 16 140 0M-70 -66q70 16 140 0"), 4, PALETTE.cornShade);
    },
  );
  strokeShape(ctx, new Path2D(COB));

  drawVegetableFace(ctx, pose, { y: -156, spread: 25, size: 1 });

  drawShape(ctx, new Path2D(`M-12 -40Q-70 -52 -64 -112Q-70 -146 ${-102 - flap} -164Q-104 -82 -74 -52Q-48 -32 -12 -40Z`), PALETTE.leafLight);
  drawShape(ctx, new Path2D(`M12 -40Q70 -52 64 -112Q70 -146 ${102 + flap} -164Q104 -82 74 -52Q48 -32 12 -40Z`), PALETTE.leafLight);
  strokeShape(ctx, new Path2D(`M-24 -46Q-70 -66 ${-92 - flap / 2} -136M24 -46Q70 -66 ${92 + flap / 2} -136`), 4.5, PALETTE.leaf);
};

const TOMATO_LEAVES =
  "M0 -226L-18 -206L-64 -222L-44 -196L-78 -180L-30 -190L-14 -168L4 -192L30 -172L32 -196L76 -184L46 -206L62 -228L18 -208Z";

// Une tomate ronde et trop mûre. Blessée, elle gonfle et se fend : ses pépins vont gicler.
const drawTomato = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const { isSwollen } = pose;
  const swell = isSwollen ? 1.1 + loopingSine(pose.frame, 0.5) * 0.05 : 1;
  const swing = stride * 18 + loopingSine(pose.frame, 0.14) * 7;

  withTransform(
    ctx,
    () => {
      // La tomate gonfle depuis sa base.
      ctx.translate(0, -46);
      ctx.scale(swell, swell);
      ctx.translate(0, 46);
    },
    () => {
      drawShape(ctx, ellipse(0, -126, 100, 84), isSwollen ? PALETTE.tomatoRipe : PALETTE.tomato);
      strokeShape(ctx, new Path2D("M-70 -158q-18 30 -8 56M70 -158q14 22 12 42"), 9, PALETTE.tomatoShade);
      strokeShape(ctx, new Path2D("M-62 -174q14 -18 36 -20"), 11, PALETTE.ketchupLight);
      if (isSwollen) {
        strokeShape(ctx, new Path2D("M-96 -112l24 8l-10 14l22 12M94 -138l-22 6l8 16l-20 8"), 6);
      }
      drawVegetableFace(ctx, pose, { y: -126, spread: 28, size: 1.08 });
      drawShape(ctx, new Path2D(TOMATO_LEAVES), PALETTE.leaf);
      strokeShape(ctx, new Path2D("M0 -206q-4 -28 16 -40"), 16);
      strokeShape(ctx, new Path2D("M0 -206q-4 -28 16 -40"), 6, PALETTE.leafLight);
    },
  );
  const left = { x: -112 - swing / 2, y: -96 + swing };
  const right = { x: 112 - swing / 2, y: -96 - swing };
  drawFist(ctx, `M-84 -96Q-106 -76 ${left.x} ${left.y}`, left, PALETTE.tomatoShade);
  drawFist(ctx, `M84 -96Q106 -76 ${right.x} ${right.y}`, right, PALETTE.tomatoShade);
};

const POD = "M-8 -248Q78 -214 70 -130Q62 -62 4 -40Q-70 -56 -72 -136Q-70 -214 -8 -248Z";

// Une cosse entrouverte en haut : ses petits pois regardent dehors.
const drawPeaPod = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const swing = stride * 20 + loopingSine(pose.frame, 0.15) * 6;
  const wobble = loopingSine(pose.frame, 0.17) * 4;

  drawShape(ctx, new Path2D(POD), PALETTE.leafLight);
  // La fente, d'où dépassent les trois petits pois.
  drawShape(ctx, new Path2D("M-4 -238Q44 -204 42 -168Q-2 -150 -40 -170Q-42 -208 -4 -238Z"), PALETTE.broccoli, 5);
  [
    { x: -2, y: -212 - wobble },
    { x: -20, y: -184 + wobble },
    { x: 22, y: -184 - wobble / 2 },
  ].forEach(({ x, y }) => drawPeaHead(ctx, x, y, 19));
  drawShape(ctx, new Path2D("M-72 -150Q-30 -176 8 -166Q50 -154 70 -170Q68 -62 4 -40Q-70 -56 -72 -150Z"), PALETTE.lettuce);
  strokeShape(ctx, new Path2D("M-54 -120q4 40 40 62"), 8, PALETTE.leafLight);
  // La queue en tire-bouchon.
  strokeShape(ctx, new Path2D(`M-8 -248q-4 -22 14 -28q18 -4 16 ${10 + wobble / 2}q-6 10 -14 2`), 7, PALETTE.leaf);

  drawVegetableFace(ctx, pose, { y: -114, spread: 25, size: 0.95 });
  const left = { x: -92 - swing / 2, y: -100 + swing };
  const right = { x: 92 - swing / 2, y: -100 - swing };
  drawFist(ctx, `M-60 -100Q-84 -80 ${left.x} ${left.y}`, left, PALETTE.lettuce);
  drawFist(ctx, `M60 -100Q84 -80 ${right.x} ${right.y}`, right, PALETTE.lettuce);
};

// La tête d'un petit pois encore dans sa cosse.
const drawPeaHead = (ctx: Ctx, x: number, y: number, radius: number) => {
  drawShape(ctx, ellipse(x, y, radius), PALETTE.stem, 5);
  [-1, 1].forEach((side) => fillShape(ctx, ellipse(x + 2 + side * 6, y - 1, 3.5), INK));
};

// Un petit pois lâché : une boule verte qui rebondit, avec la même colère que les grands.
const drawPea = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const swing = stride * 30 + loopingSine(pose.frame, 0.25) * 10;

  drawShape(ctx, ellipse(0, -128, 86, 82), PALETTE.lettuce);
  strokeShape(ctx, new Path2D("M-58 -158q12 -28 42 -34"), 13, PALETTE.stem);
  strokeShape(ctx, new Path2D("M2 -208q-6 -30 22 -36M4 -208q10 -20 34 -14"), 11, PALETTE.leaf);
  drawVegetableFace(ctx, pose, { y: -130, spread: 30, size: 1.2 });
  const left = { x: -108, y: -112 + swing };
  const right = { x: 108, y: -112 - swing };
  drawFist(ctx, `M-78 -104Q-96 -94 ${left.x} ${left.y}`, left, PALETTE.lettuce);
  drawFist(ctx, `M78 -104Q96 -94 ${right.x} ${right.y}`, right, PALETTE.lettuce);
};

const CHILI = "M-58 -202Q-4 -232 56 -204Q84 -150 52 -96Q30 -54 -26 -34Q-60 -24 -86 -44Q-44 -52 -36 -84Q-72 -138 -58 -202Z";

// Un piment sec et nerveux, à la pointe recourbée. En prenant son élan, il fume par la tête.
const drawChili = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const isCharging = pose.face === "charging";
  const pump = stride * 30 + loopingSine(pose.frame, 0.3) * 8;

  if (isCharging) {
    [-1, 1].forEach((side) => {
      const rise = (pose.frame * 3 + side * 9) % CHILI_STEAM_CYCLE;
      drawBlob(ctx, [ellipse(side * 62, -222 - rise, 17 - rise / 4), ellipse(side * 84, -238 - rise, 12 - rise / 5)], PALETTE.paper, 3.5);
    });
  }
  drawShape(ctx, new Path2D(CHILI), isCharging ? PALETTE.chiliHot : PALETTE.chili);
  strokeShape(ctx, new Path2D("M-44 -186q-10 36 4 66"), 10, PALETTE.ketchupLight);
  strokeShape(ctx, new Path2D("M48 -128q-12 34 -42 58"), 8, PALETTE.tomatoShade);
  // La calotte verte et sa queue.
  drawShape(ctx, new Path2D("M-62 -198Q-52 -234 -2 -236Q50 -234 62 -198L38 -208L22 -188L2 -212L-20 -188L-38 -210Z"), PALETTE.leaf);
  strokeShape(ctx, new Path2D(`M-2 -234q-2 -30 ${26 + pump / 6} -40`), 24);
  strokeShape(ctx, new Path2D(`M-2 -234q-2 -30 ${26 + pump / 6} -40`), 10, PALETTE.leafLight);

  drawVegetableFace(ctx, pose, { y: -144, spread: 24, size: 0.98 });
  const left = { x: -82, y: -108 + pump };
  const right = { x: 92, y: -108 - pump };
  drawFist(ctx, `M-46 -102Q-70 -90 ${left.x} ${left.y}`, left, PALETTE.chiliHot);
  drawFist(ctx, `M46 -102Q70 -90 ${right.x} ${right.y}`, right, PALETTE.chiliHot);
};

const BULB = "M0 -252Q8 -222 46 -206Q104 -176 98 -116Q90 -46 0 -40Q-90 -46 -98 -116Q-104 -176 -46 -206Q-8 -222 0 -252Z";

// Les couches d'un oignon, de la peau au cœur : chacune est plus petite que la précédente.
const ONION_SKINS = [
  { fill: PALETTE.onion, lines: PALETTE.onionShade, size: 1 },
  { fill: PALETTE.onionPurple, lines: PALETTE.onionPurpleShade, size: 0.87 },
  { fill: PALETTE.onionCore, lines: PALETTE.stem, size: 0.74 },
];

const drawOnion = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const { lostLayers } = pose;
  const { fill, lines, size } = ONION_SKINS[lostLayers];
  const swing = stride * 18 + loopingSine(pose.frame, 0.11) * 6;
  const sway = loopingSine(pose.frame, 0.09) * 6;

  withTransform(
    ctx,
    () => {
      // L'oignon rétrécit vers sa base.
      ctx.translate(0, -40);
      ctx.scale(size, size);
      ctx.translate(0, 40);
    },
    () => {
      // Les tiges vertes et les racines.
      strokeShape(ctx, new Path2D(`M-4 -244q-14 -30 ${-30 + sway} -36M4 -244q0 -34 ${24 + sway} -44`), 24);
      strokeShape(ctx, new Path2D(`M-4 -244q-14 -30 ${-30 + sway} -36M4 -244q0 -34 ${24 + sway} -44`), 10, PALETTE.leafLight);
      drawShape(ctx, new Path2D(BULB), fill);
      strokeShape(ctx, new Path2D("M-12 -226Q-92 -150 -44 -50M12 -226Q92 -150 44 -50M-58 -186Q-86 -130 -76 -82M58 -186Q86 -130 76 -82"), 6, lines);
      strokeShape(ctx, new Path2D("M-26 -40l-8 16M-6 -38l-2 18M16 -39l6 16"), 6);
      // Un lambeau de peau qui se décolle.
      drawShape(ctx, new Path2D(`M70 -190q40 ${4 + sway} 46 42q-24 -18 -40 -6z`), lines, 5);
      drawVegetableFace(ctx, pose, { y: -126, spread: 28, size: 1.1 });
      // Il pleure de rage, à chaque couche perdue un peu plus fort.
      drawOnionTears(ctx, pose.frame, lostLayers);
    },
  );
  const left = { x: (-108 - swing / 2) * size, y: -96 + swing };
  const right = { x: (108 - swing / 2) * size, y: -96 - swing };
  drawFist(ctx, `M${-78 * size} -94Q${-102 * size} -74 ${left.x} ${left.y}`, left, fill);
  drawFist(ctx, `M${78 * size} -94Q${102 * size} -74 ${right.x} ${right.y}`, right, fill);
};

const drawOnionTears = (ctx: Ctx, frame: number, lostLayers: number) => {
  const length = 16 + lostLayers * 5;
  [-1, 1].forEach((side) => {
    const fall = (frame + (side > 0 ? 11 : 0)) % TEAR_FALL_CYCLE;
    const x = 8 + side * 52;
    const y = -108 + fall * 2;
    drawShape(ctx, new Path2D(`M${x} ${y}q${length / 2} ${length} 0 ${length + 6}q${-length / 2} -6 0 ${-length - 6}z`), PALETTE.tear, 3.5);
  });
};

const MUSHROOM_CAP = "M-112 -158Q-114 -270 0 -274Q114 -270 112 -158Q108 -136 62 -142Q0 -156 -62 -142Q-108 -136 -112 -158Z";
const MUSHROOM_STEM = "M-50 -160Q-42 -108 -60 -66Q-62 -40 0 -40Q62 -40 60 -66Q42 -108 50 -160Z";
const MUSHROOM_CAP_SPOTS = [
  { x: -68, y: -208, radiusX: 19, radiusY: 16 },
  { x: -10, y: -244, radiusX: 23, radiusY: 16 },
  { x: 60, y: -218, radiusX: 21, radiusY: 18 },
  { x: 14, y: -186, radiusX: 13, radiusY: 11 },
  { x: -40, y: -174, radiusX: 9, radiusY: 8 },
  { x: 86, y: -172, radiusX: 10, radiusY: 10 },
];

// Un champignon trapu : un pied pâle qui porte son visage et un grand chapeau à pois, qui dodeline.
const drawMushroom = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const swing = stride * 18 + loopingSine(pose.frame, 0.13) * 6;
  const tilt = loopingSine(pose.frame, 0.1) * 0.05 - stride * 0.04;

  drawShape(ctx, new Path2D(MUSHROOM_STEM), PALETTE.mushroomStem);
  withTransform(
    ctx,
    () => {
      // Le chapeau penche autour du haut du pied.
      ctx.translate(0, -150);
      ctx.rotate(tilt);
      ctx.translate(0, 150);
    },
    () => {
      drawShape(ctx, new Path2D(MUSHROOM_CAP), PALETTE.mushroom);
      strokeShape(ctx, new Path2D("M-96 -154Q0 -176 96 -154"), 6, PALETTE.mushroomShade);
      MUSHROOM_CAP_SPOTS.forEach(({ x, y, radiusX, radiusY }) => drawShape(ctx, ellipse(x, y, radiusX, radiusY), PALETTE.mushroomStem, 5));
    },
  );

  drawVegetableFace(ctx, pose, { y: -102, spread: 23, size: 0.9 });
  const left = { x: -84 - swing / 2, y: -82 + swing };
  const right = { x: 84 - swing / 2, y: -82 - swing };
  drawFist(ctx, `M-48 -88Q-72 -68 ${left.x} ${left.y}`, left, PALETTE.mushroomStem);
  drawFist(ctx, `M48 -88Q72 -68 ${right.x} ${right.y}`, right, PALETTE.mushroomStem);
};

const GARLIC_BULB =
  "M-12 -252Q0 -262 12 -252Q10 -214 40 -204Q74 -214 94 -172Q116 -112 80 -70Q60 -42 30 -54Q16 -36 0 -40Q-16 -36 -30 -54Q-60 -42 -80 -70Q-116 -112 -94 -172Q-74 -214 -40 -204Q-10 -214 -12 -252Z";

// Une tête d'ail ventrue : des gousses qui bombent, un long col, des veines violettes et une tige qui frise.
const drawGarlic = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const swing = stride * 18 + loopingSine(pose.frame, 0.12) * 6;
  const curl = loopingSine(pose.frame, 0.09) * 6;
  const stem = new Path2D(`M2 -252q-6 -32 ${22 + curl} -36q26 0 18 26q-8 12 -18 2`);

  strokeShape(ctx, stem, 22);
  strokeShape(ctx, stem, 9, PALETTE.leafLight);
  strokeShape(ctx, new Path2D("M-22 -44l-10 14M0 -38v16M22 -44l10 14"), 6);
  drawShape(ctx, new Path2D(GARLIC_BULB), PALETTE.garlic);
  strokeShape(ctx, new Path2D("M-36 -200Q-66 -128 -30 -54M36 -200Q66 -128 30 -54M-4 -236v30"), 6, PALETTE.garlicShade);
  strokeShape(ctx, new Path2D("M-72 -176q-20 34 -10 74M74 -172q18 34 6 70M-14 -208q-12 14 -16 30"), 8, PALETTE.garlicStreak);

  drawVegetableFace(ctx, pose, { y: -128, spread: 26, size: 1 });
  const left = { x: -104 - swing / 2, y: -92 + swing };
  const right = { x: 104 - swing / 2, y: -92 - swing };
  drawFist(ctx, `M-82 -92Q-100 -74 ${left.x} ${left.y}`, left, PALETTE.garlicShade);
  drawFist(ctx, `M82 -92Q100 -74 ${right.x} ${right.y}`, right, PALETTE.garlicShade);
};

// Le Roi Chou : un gros chou de Bruxelles en couches de feuilles, couronné.
const drawSprout = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const flex = loopingSine(pose.frame, 0.1) * 5 + stride * 12;
  const isCharging = pose.face === "charging";

  // Les grandes feuilles du dos, comme une cape.
  drawShape(ctx, new Path2D(`M-60 -60Q-160 -80 ${-150 - flex} -190Q-96 -190 -82 -150Z`), PALETTE.sproutShade);
  drawShape(ctx, new Path2D(`M60 -60Q160 -80 ${150 + flex} -190Q96 -190 82 -150Z`), PALETTE.sproutShade);
  drawShape(ctx, ellipse(0, -154, 112, 112), isCharging ? PALETTE.sproutShade : PALETTE.sprout);
  // Les feuilles qui enveloppent le bas, l'une sur l'autre.
  drawShape(ctx, new Path2D("M-108 -180Q-130 -70 -30 -46Q18 -40 26 -52Q-64 -74 -76 -200Z"), PALETTE.sproutLight);
  drawShape(ctx, new Path2D("M108 -180Q130 -70 30 -46Q-18 -40 -26 -52Q64 -74 76 -200Z"), PALETTE.sproutLight);
  strokeShape(ctx, new Path2D("M-98 -150q8 66 70 92M98 -150q-8 66 -70 92M-100 -120l22 -2M100 -120l-22 -2"), 6, PALETTE.sproutPale);
  strokeShape(ctx, new Path2D("M-66 -232q26 -26 56 -28M40 -252q28 10 44 34"), 9, PALETTE.sproutLight);

  drawCrown(ctx, loopingSine(pose.frame, 0.07) * 0.06 + (pose.face === "hurt" ? 0.35 : 0));
  drawBossFace(ctx, pose);

  const raise = isCharging ? 70 : 0;
  const left = { x: -142 - flex / 2, y: -96 + flex - raise };
  const right = { x: 142 + flex / 2, y: -96 - flex - raise };
  drawLimb(ctx, new Path2D(`M-92 -100Q-134 -70 ${left.x} ${left.y}`), PALETTE.sproutPale, 24);
  drawShape(ctx, ellipse(left.x, left.y, 33, 29), PALETTE.sproutPale);
  drawLimb(ctx, new Path2D(`M92 -100Q134 -70 ${right.x} ${right.y}`), PALETTE.sproutPale, 24);
  drawShape(ctx, ellipse(right.x, right.y, 33, 29), PALETTE.sproutPale);
  [left, right].forEach(({ x, y }) => strokeShape(ctx, new Path2D(`M${x - 14} ${y - 6}v14M${x} ${y - 9}v17M${x + 14} ${y - 6}v14`), 5));
};

const drawCrown = (ctx: Ctx, tilt: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(4, -262);
      ctx.rotate(tilt);
    },
    () => {
      drawShape(ctx, new Path2D("M-48 6L-58 -52L-27 -26L0 -66L27 -26L58 -52L48 6Q0 -10 -48 6Z"), PALETTE.gold);
      [
        { x: -58, y: -52 },
        { x: 0, y: -66 },
        { x: 58, y: -52 },
      ].forEach(({ x, y }) => drawShape(ctx, ellipse(x, y, 9), PALETTE.ketchup, 4));
      drawShape(ctx, ellipse(0, -18, 9, 11), PALETTE.ketchup, 4);
    },
  );
};

const CHICON = "M0 -318Q46 -270 74 -196Q104 -118 80 -74Q54 -40 0 -40Q-54 -40 -80 -74Q-104 -118 -74 -196Q-46 -270 0 -318Z";
const CHICON_HEART = "M0 -250Q40 -218 66 -160Q92 -92 66 -62Q42 -40 0 -40Q-42 -40 -66 -62Q-92 -92 -66 -160Q-40 -218 0 -250Z";

// Le Baron Chicon : un grand chicon pâle, en haut-de-forme, monocle et moustache.
const drawEndive = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const flex = loopingSine(pose.frame, 0.1) * 5 + stride * 14;

  // Les grandes feuilles du dehors, qui s'écartent.
  [-1, 1].forEach((side) => {
    drawShape(ctx, new Path2D(`M${side * 40} -52Q${side * 140} -70 ${side * (132 + flex)} -230Q${side * 74} -196 ${side * 54} -130Z`), PALETTE.chiconShade);
  });
  drawShape(ctx, new Path2D(CHICON), pose.face === "charging" ? PALETTE.chiconLeaf : PALETTE.chicon);
  drawShape(ctx, new Path2D("M0 -318Q22 -296 38 -264Q16 -272 0 -254Q-16 -272 -38 -264Q-22 -296 0 -318Z"), PALETTE.chiconTip, 5);
  strokeShape(ctx, new Path2D("M-52 -212Q-80 -120 -40 -56M52 -212Q80 -120 40 -56M-20 -268Q-34 -240 -38 -226"), 6, PALETTE.chiconShade);
  // Les feuilles du bas, croisées comme un gilet.
  drawShape(ctx, new Path2D("M-80 -122Q-92 -46 -8 -42Q22 -44 28 -56Q-40 -74 -52 -140Z"), PALETTE.chiconLeaf);
  drawShape(ctx, new Path2D("M80 -122Q92 -46 8 -42Q-22 -44 -28 -56Q40 -74 52 -140Z"), PALETTE.chiconLeaf);

  drawTopHat(ctx, loopingSine(pose.frame, 0.07) * 0.05 + (pose.face === "hurt" ? 0.4 : -0.08));
  drawBaronFace(ctx, pose, -170);
  drawBaronFists(ctx, pose, flex, 92);
};

// Ses feuilles perdues : le cœur, plus petit, sans chapeau, qui garde son monocle.
const drawEndiveHeart = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const flex = loopingSine(pose.frame, 0.2) * 7 + stride * 22;

  drawShape(ctx, new Path2D(CHICON_HEART), pose.face === "charging" ? PALETTE.chiconLeaf : PALETTE.chiconHeart);
  drawShape(ctx, new Path2D("M0 -250Q18 -232 32 -206Q14 -214 0 -198Q-14 -214 -32 -206Q-18 -232 0 -250Z"), PALETTE.chiconTip, 5);
  // Un reste de feuille arrachée de chaque côté.
  drawShape(ctx, new Path2D("M-62 -66l-34 -8l18 -12l-22 -16l40 2Z"), PALETTE.chiconShade, 5);
  drawShape(ctx, new Path2D("M62 -66l34 -8l-18 -12l22 -16l-40 2Z"), PALETTE.chiconShade, 5);

  drawBaronFace(ctx, pose, -136);
  drawBaronFists(ctx, pose, flex, 70);
};

const drawBaronFists = (ctx: Ctx, pose: VegetablePose, flex: number, shoulder: number) => {
  const raise = pose.face === "charging" ? 60 : 0;
  [-1, 1].forEach((side) => {
    const hand = { x: side * (shoulder + 46 + flex / 2), y: -96 + side * -flex - raise };
    drawLimb(ctx, new Path2D(`M${side * shoulder * 0.8} -96Q${side * (shoulder + 34)} -66 ${hand.x} ${hand.y}`), PALETTE.chiconLeaf, 20);
    // Des gants blancs de baron.
    drawShape(ctx, ellipse(hand.x, hand.y, 28, 25), PALETTE.white);
  });
};

const drawTopHat = (ctx: Ctx, tilt: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(2, -290);
      ctx.rotate(tilt);
    },
    () => {
      drawShape(ctx, new Path2D("M-40 2L-36 -74Q0 -84 36 -74L40 2Q0 14 -40 2Z"), PALETTE.ink);
      drawShape(ctx, new Path2D("M-39 -18Q0 -8 39 -18L40 2Q0 14 -40 2Z"), PALETTE.ketchup, 4);
      drawShape(ctx, ellipse(0, 6, 66, 14), PALETTE.ink);
    },
  );
};

const boxAround = (halfWidth: number, top: number, bottom: number): SpriteBox => ({
  left: -halfWidth,
  right: halfWidth,
  top,
  bottom,
});

const broccoliVegetable = (
  { scale, shadowWidth, pace }: Pick<Vegetable, "scale" | "shadowWidth" | "pace">,
  stage: BroccoliStage,
): Vegetable => ({ scale, shadowWidth, pace, box: boxAround(100, -152, 17), draw: broccoliDrawing(stage) });

const VEGETABLES: Record<EnemyKind, Vegetable> = {
  broccoli: broccoliVegetable({ scale: 0.43, shadowWidth: 36, pace: 0.16 }, { florets: ["left", "right", "crown"], stemWidth: 1 }),
  broccoliTwoFlorets: broccoliVegetable({ scale: 0.41, shadowWidth: 32, pace: 0.2 }, { florets: ["right", "crown"], stemWidth: 0.86 }),
  broccoliCrownOnly: broccoliVegetable({ scale: 0.39, shadowWidth: 27, pace: 0.28 }, { florets: ["crown"], stemWidth: 0.74 }),
  broccoliStalk: broccoliVegetable({ scale: 0.37, shadowWidth: 21, pace: 0.45 }, { florets: [], stemWidth: 0.66 }),
  carrot: { scale: 0.35, box: boxAround(60, -120, 13), shadowWidth: 22, pace: 0.42, draw: drawCarrot },
  tomato: { scale: 0.39, box: boxAround(71, -123, 16), shadowWidth: 33, pace: 0.2, draw: drawTomato },
  corn: { scale: 0.39, box: boxAround(64, -131, 14), shadowWidth: 27, pace: 0.26, draw: drawCorn },
  peapod: { scale: 0.39, box: boxAround(63, -122, 15), shadowWidth: 29, pace: 0.22, draw: drawPeaPod },
  pea: { scale: 0.24, box: boxAround(48, -70, 11), shadowWidth: 16, pace: 0.5, draw: drawPea },
  chili: { scale: 0.37, box: boxAround(60, -119, 13), shadowWidth: 24, pace: 0.34, draw: drawChili },
  onion: { scale: 0.46, box: boxAround(81, -153, 19), shadowWidth: 40, pace: 0.18, draw: drawOnion },
  mushroom: { scale: 0.36, box: boxAround(64, -112, 13), shadowWidth: 26, pace: 0.3, draw: drawMushroom },
  garlic: { scale: 0.36, box: boxAround(64, -120, 13), shadowWidth: 26, pace: 0.24, draw: drawGarlic },
  sprout: { scale: 0.62, box: boxAround(139, -229, 28), shadowWidth: 68, pace: 0.11, draw: drawSprout },
  endive: { scale: 0.6, box: boxAround(120, -240, 28), shadowWidth: 58, pace: 0.13, draw: drawEndive },
  endiveHeart: { scale: 0.52, box: boxAround(100, -160, 24), shadowWidth: 40, pace: 0.34, draw: drawEndiveHeart },
};

interface FacePlace {
  y: number;
  spread: number;
  size: number;
}

const drawVegetableFace = (ctx: Ctx, { face, frame }: VegetablePose, { y, spread, size }: FacePlace) => {
  withTransform(
    ctx,
    () => {
      // Décalé vers l'avant : le légume regarde sa cible.
      ctx.translate(8, y);
      ctx.scale(size, size);
    },
    () => FACES[face](ctx, spread, frame),
  );
};

type FaceDrawing = (ctx: Ctx, spread: number, frame: number) => void;

const drawAngryEyes = (ctx: Ctx, spread: number, frame: number) => {
  const look = loopingSine(frame, 0.05) * 2;
  [-1, 1].forEach((side) => {
    drawShape(ctx, ellipse(side * spread, 0, 17, 18), PALETTE.white, 5.5);
    fillShape(ctx, ellipse(side * spread + 4 + look, 3, 7.5), INK);
    fillShape(ctx, ellipse(side * spread + 2 + look, 0, 2.5), PALETTE.white);
  });
};

// Les sourcils en colère : plus bas vers le nez.
const drawBrows = (ctx: Ctx, spread: number, drop: number) => {
  [-1, 1].forEach((side) => {
    strokeShape(ctx, new Path2D(`M${side * (spread + 20)} ${-31 + drop / 2}L${side * (spread - 17)} ${-13 + drop}`), 13);
  });
};

const FACES: Record<EnemyFace, FaceDrawing> = {
  angry: (ctx, spread, frame) => {
    drawAngryEyes(ctx, spread, frame);
    drawBrows(ctx, spread, loopingSine(frame, 0.11) * 2);
    drawShape(ctx, new Path2D("M-28 43Q0 18 28 43Q0 36 -28 43Z"), PALETTE.white, 6);
    strokeShape(ctx, new Path2D("M-9 33v7M9 33v7"), 4);
  },
  blink: (ctx, spread) => {
    [-1, 1].forEach((side) => strokeShape(ctx, new Path2D(`M${side * spread - 14} 0q14 8 28 0`), 7));
    drawBrows(ctx, spread, 4);
    strokeShape(ctx, new Path2D("M-22 40Q0 24 22 40"), 7);
  },
  grimace: (ctx, spread, frame) => {
    drawAngryEyes(ctx, spread, frame * 6);
    drawBrows(ctx, spread, -3);
    drawShape(ctx, new Path2D("M-28 27Q0 36 28 27Q20 52 0 52Q-20 52 -28 27Z"), INK, 6);
    const wag = loopingSine(frame, 0.35) * 8;
    drawShape(ctx, new Path2D(`M-12 42Q${-18 + wag} 78 ${2 + wag} 74Q${20 + wag} 70 14 42Z`), PALETTE.cheek, 5);
  },
  charging: (ctx, spread) => {
    [-1, 1].forEach((side) => {
      strokeShape(ctx, new Path2D(`M${side * (spread + 14)} -8L${side * (spread - 10)} 3L${side * (spread + 14)} 12`), 7);
      drawShape(ctx, ellipse(side * 34, 30, 19, 17), PALETTE.ketchupLight, 5);
    });
    drawBrows(ctx, spread, 2);
    drawShape(ctx, ellipse(0, 34, 10), INK, 5);
  },
  stuck: (ctx, spread, frame) => {
    [-1, 1].forEach((side) => {
      drawShape(ctx, ellipse(side * spread, 0, 17, 18), PALETTE.white, 5.5);
      // Les yeux tournent, chacun dans son sens.
      const turn = frame * loopingSpeed(0.12) * side;
      fillShape(ctx, ellipse(side * spread + Math.cos(turn) * 6, Math.sin(turn) * 6, 6.5), INK);
      drawShape(ctx, new Path2D(`M${side * spread - 18} -2q18 -26 36 0z`), PALETTE.stem, 5);
    });
    drawBrows(ctx, spread, -12);
    strokeShape(ctx, new Path2D("M-26 36q7 -10 13 0t13 0t13 0t13 0"), 6);
    // Une giclée de mayonnaise sur le front, qui coule.
    const drip = 8 + Math.abs(loopingSine(frame, 0.06)) * 16;
    drawBlob(
      ctx,
      [ellipse(-8, -48, 26, 14), ellipse(18, -46, 16, 11), ellipse(-24, -40 + drip / 2, 7, drip), ellipse(22, -40 + drip / 4, 6, drip / 2 + 4)],
      PALETTE.mayo,
      4,
    );
  },
  hurt: (ctx, spread, frame) => {
    [-1, 1].forEach((side) => {
      strokeShape(ctx, new Path2D(`M${side * (spread + 14)} -11L${side * (spread - 11)} 1L${side * (spread + 14)} 13`), 8);
    });
    drawShape(ctx, new Path2D("M-30 40q8 -24 30 -20q26 -4 30 20q-14 -8 -20 4q-10 -10 -20 0q-8 -12 -20 -4z"), PALETTE.white, 6);
    drawShape(ctx, star(spread + 40, -30, 17, frame * loopingSpeed(0.2)), PALETTE.page, 5);
  },
};

const drawBossEyes = (ctx: Ctx, frame: number, pupil: number) => {
  const look = loopingSine(frame, 0.04) * 4;
  [-1, 1].forEach((side) => {
    drawShape(ctx, ellipse(side * 36, 0, 27, 23), PALETTE.gold, 6);
    fillShape(ctx, ellipse(side * 36 - side * 4 + look, 4, pupil), PALETTE.ketchup);
    fillShape(ctx, ellipse(side * 36 - side * 4 + look, 4, pupil / 2), INK);
  });
};

// Un seul gros sourcil broussailleux, plus bas au milieu.
const drawBossBrow = (ctx: Ctx, drop: number) => {
  drawShape(ctx, new Path2D(`M-76 -44Q-40 -40 0 ${-8 + drop}Q40 -40 76 -44Q60 -20 30 -18L0 ${8 + drop}L-30 -18Q-60 -20 -76 -44Z`), PALETTE.ink, 4);
};

const BOSS_MOUTH = "M-52 36Q0 20 52 36Q44 80 0 82Q-44 80 -52 36Z";

const drawBossMouth = (ctx: Ctx) => {
  drawShape(ctx, new Path2D(BOSS_MOUTH), INK, 6);
  drawShape(ctx, new Path2D("M-48 37l12 20l12 -23l12 21l12 -23l12 23l12 -21l12 23l12 -20q-48 -15 -96 0z"), PALETTE.white, 3);
  drawShape(ctx, new Path2D("M-34 72l10 -17l12 19l12 -18l12 18l12 -19l10 17q-34 16 -68 0z"), PALETTE.white, 3);
};

const BOSS_FACES: Record<EnemyFace, (ctx: Ctx, frame: number) => void> = {
  angry: (ctx, frame) => {
    drawBossEyes(ctx, frame, 11);
    drawBossBrow(ctx, loopingSine(frame, 0.09) * 4);
    drawBossMouth(ctx);
  },
  // Les yeux fermés et le sourire en coin : le roi se moque.
  blink: (ctx) => {
    [-1, 1].forEach((side) => strokeShape(ctx, new Path2D(`M${side * 36 - 22} 2q22 14 44 0`), 9));
    drawBossBrow(ctx, -2);
    strokeShape(ctx, new Path2D("M-42 56Q6 70 46 38"), 9);
    drawShape(ctx, new Path2D("M14 60l8 18l8 -22z"), PALETTE.white, 4);
  },
  grimace: (ctx, frame) => {
    drawShape(ctx, ellipse(-36, 0, 29, 27), PALETTE.gold, 6);
    fillShape(ctx, ellipse(-32, 2, 9), INK);
    strokeShape(ctx, new Path2D("M16 -4l22 8l24 -10"), 9);
    drawBossBrow(ctx, -6);
    drawShape(ctx, new Path2D("M-46 36Q0 46 46 36Q34 70 0 70Q-34 70 -46 36Z"), INK, 6);
    const wag = loopingSine(frame, 0.3) * 12;
    drawShape(ctx, new Path2D(`M-20 56Q${-30 + wag} 118 ${4 + wag} 112Q${34 + wag} 106 22 56Z`), PALETTE.cheek, 6);
    strokeShape(ctx, new Path2D(`M2 62q${wag / 2} 20 ${wag} 36`), 4);
  },
  // Les joues gonflées, les yeux exorbités, la fumée aux oreilles : la salve arrive.
  charging: (ctx, frame) => {
    drawBossEyes(ctx, frame * 8, 6);
    drawBossBrow(ctx, 8);
    const swell = 1 + loopingSine(frame, 0.6) * 0.08;
    [-1, 1].forEach((side) => drawShape(ctx, ellipse(side * 58, 48, 34 * swell, 30 * swell), PALETTE.ketchupLight, 6));
    drawShape(ctx, ellipse(0, 54, 19 * swell), INK, 7);
    [-1, 1].forEach((side) => {
      const rise = (frame * 2) % BOSS_STEAM_CYCLE;
      drawBlob(ctx, [ellipse(side * 122, -10 - rise, 15), ellipse(side * 138, -24 - rise, 11)], PALETTE.paper, 3);
    });
  },
  stuck: (ctx, frame) => {
    [-1, 1].forEach((side) => {
      drawShape(ctx, ellipse(side * 36, 0, 27, 23), PALETTE.gold, 6);
      strokeShape(ctx, ellipse(side * 36, 2, 13, 11, frame * loopingSpeed(0.1)), 4);
      fillShape(ctx, ellipse(side * 36 + Math.cos(frame * loopingSpeed(0.2)) * 5, 2, 5), INK);
    });
    strokeShape(ctx, new Path2D("M-48 58q12 -18 24 0t24 0t24 0t24 0"), 9);
    drawBlob(ctx, [ellipse(-18, -60, 46, 22), ellipse(30, -56, 26, 17), ellipse(-46, -40, 11, 22), ellipse(46, -44, 10, 16)], PALETTE.mayo, 5);
  },
  hurt: (ctx, frame) => {
    [-1, 1].forEach((side) => {
      strokeShape(ctx, new Path2D(`M${side * 62} -14L${side * 20} 2L${side * 62} 18`), 11);
      drawShape(ctx, new Path2D(`M${side * 66} 16q${side * 16} 22 ${side * 2} 30q${side * -14} -4 ${side * -2} -30z`), PALETTE.tear, 4);
    });
    drawBossBrow(ctx, -14);
    drawShape(ctx, new Path2D("M-50 46q50 -24 100 0q-8 26 -50 24q-42 2 -50 -24z"), PALETTE.white, 7);
    strokeShape(ctx, new Path2D("M-46 50h92M-22 40v26M2 36v32M26 40v26"), 4);
    drawShape(ctx, star(96, -54, 26, frame * loopingSpeed(0.2)), PALETTE.page, 6);
  },
};

const drawBossFace = (ctx: Ctx, { face, frame }: VegetablePose) => {
  withTransform(
    ctx,
    () => ctx.translate(8, -168),
    () => BOSS_FACES[face](ctx, frame),
  );
};

// Le monocle, à son œil droit, et son cordon.
const drawMonocle = (ctx: Ctx) => {
  strokeShape(ctx, ellipse(30, 0, 24, 24), 10);
  strokeShape(ctx, ellipse(30, 0, 24, 24), 4, PALETTE.gold);
  strokeShape(ctx, new Path2D("M52 10q24 26 10 76"), 4);
};

// La moustache en guidon : elle se hérisse quand le Baron s'emporte.
const drawMoustache = (ctx: Ctx, curl: number) => {
  drawShape(
    ctx,
    new Path2D(`M0 32Q-30 18 -52 36Q-68 46 -74 ${30 - curl}Q-78 58 -48 56Q-24 54 0 42Q24 54 48 56Q78 58 74 ${30 - curl}Q68 46 52 36Q30 18 0 32Z`),
    PALETTE.ink,
    4,
  );
};

const drawBaronEyes = (ctx: Ctx, frame: number, pupil: number) => {
  const look = loopingSine(frame, 0.05) * 3;
  [-1, 1].forEach((side) => {
    drawShape(ctx, ellipse(side * 30, 0, 18, 17), PALETTE.white, 5);
    fillShape(ctx, ellipse(side * 30 - side * 3 + look, 3, pupil), INK);
  });
};

// Des sourcils hautains : un levé, un froncé.
const drawBaronBrows = (ctx: Ctx, lift: number) => {
  strokeShape(ctx, new Path2D(`M-54 ${-30 - lift}Q-34 ${-44 - lift} -10 -20`), 10);
  strokeShape(ctx, new Path2D("M10 -22L54 -32"), 10);
};

const BARON_FACES: Record<EnemyFace, (ctx: Ctx, frame: number) => void> = {
  angry: (ctx, frame) => {
    drawBaronEyes(ctx, frame, 7);
    drawMonocle(ctx);
    drawBaronBrows(ctx, loopingSine(frame, 0.09) * 4);
    strokeShape(ctx, new Path2D("M-18 68Q0 58 18 68"), 7);
    drawMoustache(ctx, 0);
  },
  // Les yeux clos, le menton haut : quel mépris.
  blink: (ctx) => {
    [-1, 1].forEach((side) => strokeShape(ctx, new Path2D(`M${side * 30 - 16} 4q16 -12 32 0`), 7));
    drawMonocle(ctx);
    drawBaronBrows(ctx, 10);
    drawMoustache(ctx, 6);
  },
  grimace: (ctx, frame) => {
    drawBaronEyes(ctx, frame * 6, 8);
    drawMonocle(ctx);
    drawBaronBrows(ctx, 14);
    drawShape(ctx, new Path2D("M-30 52Q0 60 30 52Q22 90 0 90Q-22 90 -30 52Z"), INK, 5);
    drawShape(ctx, ellipse(loopingSine(frame, 0.3) * 6, 78, 14, 9), PALETTE.cheek, 4);
    drawMoustache(ctx, 12);
  },
  charging: (ctx, frame) => {
    drawBaronEyes(ctx, frame * 8, 4);
    drawMonocle(ctx);
    drawBaronBrows(ctx, -8);
    drawShape(ctx, new Path2D("M-26 58h52v20q-26 10 -52 0z"), PALETTE.white, 5);
    strokeShape(ctx, new Path2D("M-10 58v24M8 58v24M-26 70h52"), 3);
    drawMoustache(ctx, 16);
  },
  stuck: (ctx, frame) => {
    [-1, 1].forEach((side) => {
      drawShape(ctx, ellipse(side * 30, 0, 18, 17), PALETTE.white, 5);
      strokeShape(ctx, ellipse(side * 30, 2, 9, 8, frame * loopingSpeed(0.1)), 4);
    });
    drawMonocle(ctx);
    strokeShape(ctx, new Path2D("M-30 72q10 -14 20 0t20 0t20 0"), 7);
    drawMoustache(ctx, -14);
    drawBlob(ctx, [ellipse(-14, -46, 36, 18), ellipse(22, -42, 22, 13), ellipse(-34, -28, 8, 18)], PALETTE.mayo, 5);
  },
  // Le monocle saute.
  hurt: (ctx, frame) => {
    [-1, 1].forEach((side) => strokeShape(ctx, new Path2D(`M${side * 48} -12L${side * 16} 2L${side * 48} 16`), 9));
    strokeShape(ctx, ellipse(70, -44 - Math.abs(loopingSine(frame, 0.3)) * 10, 20), 5, PALETTE.gold);
    drawShape(ctx, ellipse(0, 70, 20, 16), INK, 5);
    drawMoustache(ctx, -10);
    drawShape(ctx, star(-72, -54, 24, frame * loopingSpeed(0.2)), PALETTE.page, 5);
  },
};

const drawBaronFace = (ctx: Ctx, { face, frame }: VegetablePose, height: number) => {
  withTransform(
    ctx,
    () => ctx.translate(8, height),
    () => BARON_FACES[face](ctx, frame),
  );
};
