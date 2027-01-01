import { MascotFace } from "../scene";
import { drawFricadelle } from "./fricadelle";
import { drawFryFork } from "./fryFork";
import { POT_SHOULDER, PotHold, potHoldAt } from "./potHold";
import { Ctx, drawLimb, drawShape, ellipse, fillShape, INK, OUTLINE, PALETTE, roundedBox, star, strokeShape, withTransform, SHADOW } from "./pen";

export interface MascotPose {
  x: number;
  y: number;
  face: MascotFace;
  facing: 1 | -1;
  frame: number;
  isWalking: boolean;
  /** Le côté vers lequel elle sprinte, `null` quand elle ne sprinte pas. */
  runningToward: 1 | -1 | null;
  /** La direction visée, en radians sur le dessin. */
  aimAngle: number;
  /** Entre 0 et 1 : le recul du pot juste après un tir. */
  recoil: number;
  /** Entre 0 et 1 : l'avancée du rechargement du pot, `null` quand il ne se recharge pas. */
  reloadProgress: number | null;
  isFlickering: boolean;
  /** La sauce samouraï agit : des flammes entourent la mascotte. */
  isOnSamurai: boolean;
  /** Elle pleure, un nuage d'oignon collé à elle. */
  isCrying: boolean;
  /** Son cornichon est là pour encaisser le prochain coup : il est dans sa main libre. */
  hasPickle: boolean;
  /** Ce que tient la main qui tire, hors rechargement : rien tant que la fricadelle vole. */
  shootingHand: "ketchupPot" | "fryFork" | "fricadelle" | "empty";
  /** Ticks écoulés depuis la fin de la partie. */
  ticksSinceOver: number;
}

const MASCOT_SCALE = 0.42;
const FALL_TICKS = 40;
const RUNNING_PACE = 0.55;
// En radians.
const RUNNING_LEAN = 0.22;

// Le repère du dessin de public/mascot/*.svg : les pieds sont en (130, 290).
const FEET = { x: 130, y: 290 };
// La hauteur dont le cornet est soulevé pour laisser voir les jambes.
const LEG_HEIGHT = 30;

const FRIES = [
  { x: 70, y: 150, turn: -30, width: 28, height: 82 },
  { x: 186, y: 150, turn: 21, width: 28, height: 100 },
  { x: 98, y: 150, turn: -15, width: 32, height: 130 },
  { x: 128, y: 150, turn: -4, width: 30, height: 108 },
  { x: 158, y: 150, turn: 7, width: 34, height: 128 },
  { x: 84, y: 152, turn: -21, width: 28, height: 62 },
  { x: 172, y: 152, turn: 15, width: 30, height: 80 },
  { x: 114, y: 154, turn: -8, width: 32, height: 90 },
  { x: 144, y: 154, turn: 3, width: 28, height: 66 },
];

const CONE = "M48 136Q130 160 212 136Q196 206 142 276Q130 290 118 276Q64 206 48 136Z";
const EYES = [99, 149];
// Un pot vide est écrasé dans sa main : cela se voit sans la couleur.
const EMPTY_POT_SQUASH = 0.62;
// En radians.
const PICKLE_TILT = -0.4;
// De la main au milieu de la fricadelle.
const FRICADELLE_GRIP = 40;
const HELD_FRY_FORK_SIZE = { length: 140, width: 32 };
// De la main au milieu de la fourchette : `x` le long du manche, `y` en travers. La mascotte tient la fourchette près du
// bout du manche.
const FRY_FORK_GRIP = { x: 45, y: 6 };

export const drawMascot = (ctx: Ctx, pose: MascotPose) => {
  const { x, y, face, frame } = pose;
  const fall = Math.min(1, pose.ticksSinceOver / FALL_TICKS);

  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      fillShape(ctx, ellipse(-44 * fall, 0, 28 + 24 * fall, 9 + 2 * fall), SHADOW);
      ctx.scale(MASCOT_SCALE, MASCOT_SCALE);
      ctx.globalAlpha = pose.isFlickering && Math.floor(frame / 4) % 2 === 0 ? 0.65 : 1;
    },
    () => (face === "over" ? drawFallenMascot(ctx, pose, fall) : drawStandingMascot(ctx, pose)),
  );
};

const drawStandingMascot = (ctx: Ctx, pose: MascotPose) => {
  const { face, facing, frame, isWalking, runningToward } = pose;
  const pace = runningToward === null ? 0.32 : RUNNING_PACE;
  const stride = isWalking ? Math.sin(frame * pace) : 0;
  const hop = isWalking ? Math.abs(Math.cos(frame * pace)) * 14 : 0;
  // Elle se penche dans sa course, même quand elle vise derrière elle : le repère est en miroir avec `facing`.
  const lean = runningToward === null ? 0 : runningToward * facing * RUNNING_LEAN;
  const breath = isWalking ? 0 : Math.sin(frame * 0.07) * 0.022;
  const shiver = face === "hurt" ? Math.sin(frame * 2.2) * 7 : 0;
  // Le pot vise à droite : tourné vers la gauche, tout le personnage est en miroir.
  const aimAngle = facing === 1 ? pose.aimAngle : Math.PI - pose.aimAngle;
  const potHold = potHoldAt({ reloadProgress: pose.reloadProgress, aimAngle, recoil: pose.recoil });

  const drawShootingArm = SHOOTING_ARMS[pose.shootingHand];

  ctx.scale(facing, 1);
  if (runningToward !== null) {
    drawSpeedLines(ctx, runningToward * facing, frame);
  }
  drawLegs(ctx, stride);

  withTransform(
    ctx,
    () => {
      ctx.translate(shiver, -hop);
      ctx.rotate(stride * 0.07 + lean - (face === "hurt" ? 0.12 : 0));
      ctx.scale(1 - breath, 1 + breath);
      ctx.translate(-FEET.x, -FEET.y - LEG_HEIGHT);
    },
    () => {
      if (pose.isOnSamurai) {
        drawFlames(ctx, frame);
      }
      // Dans le dos, le bras et le pot passent derrière le cornet.
      if (potHold.isBehindBack) {
        drawShootingArm(ctx, potHold);
      }
      drawFries(ctx, frame, isWalking ? 3 : 1.2, face === "hurt" ? 10 : 0);
      drawCone(ctx);
      drawFace(ctx, face, frame);
      drawFreeArm(ctx, { face, stride, hasPickle: pose.hasPickle });
      if (!potHold.isBehindBack) {
        drawShootingArm(ctx, potHold);
      }
      drawMoodMarks(ctx, face, frame);
      if (pose.isCrying) {
        drawTears(ctx, frame);
      }
    },
  );
};

// La partie est finie : la mascotte, en bonne santé, tombe à la renverse.
const drawFallenMascot = (ctx: Ctx, { frame }: MascotPose, fall: number) => {
  const bounce = fall < 1 ? Math.sin(fall * Math.PI) * 60 : 0;

  withTransform(
    ctx,
    () => {
      ctx.translate(0, -bounce);
      ctx.rotate(-fall * 1.35);
      ctx.translate(-FEET.x, -FEET.y - LEG_HEIGHT);
    },
    () => {
      drawFries(ctx, frame, 0.6, 16);
      drawCone(ctx);
      fillShape(ctx, new Path2D(CONE), "rgba(109, 179, 82, 0.35)");
      drawFace(ctx, "over", frame);
      drawLimb(ctx, new Path2D("M84 226Q60 222 44 240"), PALETTE.arm, 17);
      drawLimb(ctx, new Path2D("M176 226Q200 222 216 240"), PALETTE.arm, 17);
      drawLimb(ctx, new Path2D("M112 268Q104 296 92 312"), PALETTE.arm, 16);
      drawLimb(ctx, new Path2D("M148 268Q156 296 172 308"), PALETTE.arm, 16);
    },
  );

  if (fall >= 1) {
    drawDizzyStars(ctx, frame);
  }
};

const drawLegs = (ctx: Ctx, stride: number) => {
  [-1, 1].forEach((side) => {
    const lift = Math.max(0, stride * side) * 22;
    const footX = side * 22 + stride * side * 18;
    drawLimb(ctx, new Path2D(`M${side * 14} -52L${footX} ${-8 - lift}`), PALETTE.arm, 16);
    drawShape(ctx, ellipse(footX + 6, -6 - lift, 17, 10), PALETTE.ketchup);
  });
};

// Des traits de vitesse dans le dos.
const drawSpeedLines = (ctx: Ctx, side: number, frame: number) => {
  [-190, -130, -75].forEach((y, index) => {
    const start = 105 + ((frame * 9 + index * 31) % 50);
    drawLimb(ctx, new Path2D(`M${-side * start} ${y}h${-side * (55 - index * 8)}`), PALETTE.paper, 7, 4);
  });
};

// Des flammes derrière le cornet, qui dansent.
const drawFlames = (ctx: Ctx, frame: number) => {
  [
    { x: 40, y: 272, size: 1.5 },
    { x: 222, y: 280, size: 1.3 },
    { x: 8, y: 186, size: 1.9 },
    { x: 252, y: 186, size: 1.9 },
    { x: 24, y: 88, size: 1.6 },
    { x: 236, y: 82, size: 1.6 },
    { x: 130, y: 36, size: 1.5 },
  ].forEach(({ x, y, size }, index) => {
    const flicker = Math.sin(frame * 0.35 + index * 1.7);
    withTransform(
      ctx,
      () => {
        ctx.translate(x, y);
        ctx.rotate((x < 130 ? -0.35 : 0.35) + flicker * 0.12);
        ctx.scale(size, size * (1 + flicker * 0.2));
      },
      () => {
        drawShape(ctx, new Path2D("M0 22Q-28 16 -22 -10Q-20 -2 -10 -4Q-20 -34 6 -56Q2 -30 18 -20Q30 -4 22 10Q16 22 0 22Z"), PALETTE.samurai, 5);
        fillShape(ctx, new Path2D("M0 16Q-14 12 -9 -4Q-4 2 0 -2Q-4 -18 6 -28Q6 -12 12 -4Q16 14 0 16Z"), PALETTE.flame);
      },
    );
  });
};

const drawFries = (ctx: Ctx, frame: number, sway: number, bend: number) => {
  FRIES.forEach((fry, index) => {
    const turn = fry.turn + Math.sin(frame * 0.09 + index) * sway + (index % 2 === 0 ? -bend : bend);
    withTransform(
      ctx,
      () => {
        ctx.translate(fry.x, fry.y);
        ctx.rotate((turn * Math.PI) / 180);
      },
      () => {
        drawShape(ctx, roundedBox(-fry.width / 2, -fry.height, fry.width, fry.height + 20, 9), PALETTE.fry);
        strokeShape(ctx, new Path2D(`M-6 ${15 - fry.height}v${fry.height / 4}`), 5, PALETTE.fryLight);
      },
    );
  });
};

const drawCone = (ctx: Ctx) => {
  drawShape(ctx, new Path2D(CONE), PALETTE.cone);
  // Le pli est un trait d'encre à moitié transparent.
  strokeShape(ctx, new Path2D("M176 148Q160 216 124 280"), 5, "rgba(52, 25, 10, 0.55)");
};

const drawFace = (ctx: Ctx, face: MascotFace, frame: number) => {
  [82, 166].forEach((x) => fillShape(ctx, ellipse(x, 207, 12, 8), PALETTE.cheek));

  if (face === "idle" || face === "glance" || face === "shooting") {
    const gaze = face === "glance" ? Math.sin(frame * 0.08) * 8 : face === "shooting" ? 5 : 0;
    EYES.forEach((x) => drawDotEye(ctx, x + gaze, 189));
  }

  switch (face) {
    case "idle":
      strokeShape(ctx, new Path2D("M111 204q13 14 26 0"), 6);
      break;
    case "glance":
      strokeShape(ctx, new Path2D("M112 209q6 -7 12 0t12 0"), 5.5);
      break;
    case "blink":
      EYES.forEach((x) => strokeShape(ctx, new Path2D(`M${x - 10} 190q10 5 20 0`), 6));
      strokeShape(ctx, new Path2D("M111 204q13 14 26 0"), 6);
      break;
    case "shooting":
      // Sourcils froncés et langue sortie : la mascotte s'applique.
      strokeShape(ctx, new Path2D("M84 170L112 179M164 170L136 179"), 8);
      drawShape(ctx, new Path2D("M106 201q19 -5 38 0q-3 23 -19 23t-19 -23z"), PALETTE.white, 5);
      drawShape(ctx, new Path2D("M127 214q2 22 15 17q10 -7 2 -20z"), PALETTE.cheek, 4);
      strokeShape(ctx, new Path2D("M108 209q17 5 34 0"), 4);
      break;
    case "fiery":
      drawFieryFace(ctx, frame);
      break;
    case "hurt":
      strokeShape(ctx, new Path2D("M89 180l20 10l-20 10M159 180l-20 10l20 10"), 7);
      drawShape(ctx, new Path2D("M106 214q18 -22 36 0q-4 14 -18 12q-14 2 -18 -12z"), PALETTE.ketchup, 5);
      drawShape(ctx, new Path2D("M184 158q-13 22 0 28q13 -6 0 -28z"), PALETTE.tear, 4);
      break;
    case "happy":
      EYES.forEach((x) => strokeShape(ctx, new Path2D(`M${x - 11} 192q11 -17 22 0`), 7));
      drawShape(ctx, new Path2D("M103 199q21 36 42 0z"), PALETTE.ketchup, 5);
      fillShape(ctx, new Path2D("M115 213q9 -6 18 0q-9 8 -18 0z"), PALETTE.cheek);
      break;
    case "over":
      EYES.forEach((x) => strokeShape(ctx, new Path2D(`M${x - 10} 180l20 20M${x + 10} 180l-20 20`), 7));
      strokeShape(ctx, new Path2D("M104 212q10 -9 20 0t20 0"), 6);
      drawShape(ctx, new Path2D("M126 212q0 30 14 28q14 -3 6 -28z"), PALETTE.cheek, 4.5);
      break;
  }
};

const drawDotEye = (ctx: Ctx, x: number, y: number) => {
  fillShape(ctx, ellipse(x, y, 10.5), INK);
  fillShape(ctx, ellipse(x - 3.5, y - 3.5, 3.8), PALETTE.white);
  fillShape(ctx, ellipse(x + 3, y + 3.5, 1.8), PALETTE.white);
};

// La sauce pique : yeux de braise, sourcils froncés, grand cri et vapeur qui sort.
const drawFieryFace = (ctx: Ctx, frame: number) => {
  fillShape(ctx, ellipse(82, 205, 17, 12), PALETTE.ketchup);
  fillShape(ctx, ellipse(166, 205, 17, 12), PALETTE.ketchup);
  EYES.forEach((x, index) => {
    drawShape(ctx, ellipse(x, 188, 13), PALETTE.white, 4);
    drawShape(ctx, star(x, 188, 10 + Math.sin(frame * 0.5 + index) * 1.5, frame * 0.15), PALETTE.samurai, 2.5);
  });
  strokeShape(ctx, new Path2D("M80 164L114 176M168 164L134 176"), 9);
  const roar = Math.sin(frame * 0.4) * 3;
  drawShape(ctx, new Path2D(`M98 204q26 -8 52 0q-4 ${34 + roar} -26 ${34 + roar}t-26 -${34 + roar}z`), INK, 5);
  drawShape(ctx, new Path2D("M102 204q22 -7 44 0l-3 9q-19 -5 -38 0z"), PALETTE.white, 2.5);
  drawShape(ctx, new Path2D("M110 228q14 -12 28 0q-14 13 -28 0z"), PALETTE.ketchup, 2.5);
};

const drawFreeArm = (ctx: Ctx, { face, stride, hasPickle }: { face: MascotFace; stride: number; hasPickle: boolean }) => {
  const { path, hand } = freeArmOf(face, stride);

  drawLimb(ctx, new Path2D(path), PALETTE.arm, 17);
  if (hasPickle) {
    drawPickle(ctx, hand);
    // Les doigts passent devant le cornichon : elle le tient.
    drawShape(ctx, ellipse(hand.x, hand.y, 14), PALETTE.arm);
  }
};

const freeArmOf = (face: MascotFace, stride: number): { path: string; hand: { x: number; y: number } } => {
  if (face === "hurt") {
    return { path: "M80 224Q52 214 46 186", hand: { x: 46, y: 186 } };
  }
  if (face === "happy") {
    return { path: "M80 224Q50 210 52 176", hand: { x: 52, y: 176 } };
  }

  const hand = { x: 66 - stride * 22, y: 260 };

  return { path: `M80 224Q${62 - stride * 8} 238 ${hand.x} ${hand.y}`, hand };
};

// Un gros cornichon tenu par le bas, penché vers l'extérieur.
const drawPickle = (ctx: Ctx, hand: { x: number; y: number }) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(hand.x, hand.y);
      ctx.rotate(PICKLE_TILT);
    },
    () => {
      drawShape(ctx, roundedBox(-25, -104, 50, 134, 25), PALETTE.broccoli);
      strokeShape(ctx, new Path2D("M-9 -80Q-15 -40 -9 4"), 8, PALETTE.leafLight);
      [
        { x: 9, y: -82 },
        { x: 5, y: -52 },
        { x: 11, y: -24 },
        { x: -1, y: -10 },
      ].forEach(({ x, y }) => fillShape(ctx, ellipse(x, y, 5), PALETTE.leafLight));
    },
  );
};

// Le bras tient un pot de ketchup souple, tourné vers le point visé.
const drawPotArm = (ctx: Ctx, { hand, angle, recoil, isEmpty }: PotHold) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(hand.x, hand.y);
      ctx.rotate(angle);
      // Vers la gauche du personnage, le pot garde son étiquette à l'endroit.
      ctx.scale(1 - recoil * 0.14, (Math.cos(angle) < 0 ? -1 : 1) * (1 + recoil * 0.2));
      if (isEmpty) {
        ctx.scale(1, EMPTY_POT_SQUASH);
      }
    },
    () => drawSaucePot(ctx, { recoil, bodyColor: isEmpty ? PALETTE.paper : PALETTE.ketchup }),
  );

  drawAimingArm(ctx, hand);
};

// Le bras tient une fourchette à frites, pointes vers le point visé. Pendant la première moitié d'un rechargement, la main
// est vide : elle va en chercher.
const drawFryForkArm = (ctx: Ctx, { hand, angle, isEmpty }: PotHold) => {
  if (!isEmpty) {
    withTransform(
      ctx,
      () => {
        ctx.translate(hand.x, hand.y);
        ctx.rotate(angle);
        ctx.translate(FRY_FORK_GRIP.x, FRY_FORK_GRIP.y);
      },
      () => drawFryFork(ctx, HELD_FRY_FORK_SIZE, OUTLINE),
    );
  }

  drawAimingArm(ctx, hand);
};

// Le bras tient la fricadelle, tournée vers le point visé.
const drawFricadelleArm = (ctx: Ctx, { hand, angle }: PotHold) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(hand.x, hand.y);
      ctx.rotate(angle);
      ctx.translate(FRICADELLE_GRIP, 0);
    },
    () => drawFricadelle(ctx),
  );

  drawAimingArm(ctx, hand);
};

// Le bras reste levé, la main vide, tant que la fricadelle vole.
const drawEmptyHandedArm = (ctx: Ctx, { hand }: PotHold) => drawAimingArm(ctx, hand);

// Le bras qui va de l'épaule à la main levée, dessiné après ce qu'elle tient : les doigts passent devant.
const drawAimingArm = (ctx: Ctx, hand: PotHold["hand"]) => {
  drawLimb(ctx, new Path2D(`M${POT_SHOULDER.x} ${POT_SHOULDER.y}Q${(POT_SHOULDER.x + hand.x) / 2} ${hand.y + 30} ${hand.x + 6} ${hand.y + 12}`), PALETTE.arm, 18);
  drawShape(ctx, ellipse(hand.x + 6, hand.y + 12, 16), PALETTE.arm);
};

const SHOOTING_ARMS: Record<MascotPose["shootingHand"], (ctx: Ctx, potHold: PotHold) => void> = {
  ketchupPot: drawPotArm,
  fryFork: drawFryForkArm,
  fricadelle: drawFricadelleArm,
  empty: drawEmptyHandedArm,
};

const drawSaucePot = (ctx: Ctx, { recoil, bodyColor }: { recoil: number; bodyColor: string }) => {
  drawShape(ctx, new Path2D("M68 -13L84 -9L84 9L68 13Z"), PALETTE.block);
  drawShape(ctx, new Path2D("M84 -8L110 -3L110 3L84 8Z"), PALETTE.block);
  drawShape(ctx, roundedBox(-22, -28, 92, 56, 20), bodyColor);
  drawShape(ctx, roundedBox(0, -18, 46, 36, 9), PALETTE.block, 5);
  drawShape(ctx, ellipse(23, 2, 11), PALETTE.ketchup, 4);
  strokeShape(ctx, new Path2D("M16 -9l7 4l7 -4M23 -12v7"), 4, PALETTE.leaf);
  strokeShape(ctx, new Path2D("M-10 -19h48"), 5, PALETTE.ketchupLight);

  if (recoil > 0.4) {
    drawShape(ctx, star(124, 0, 24 * recoil, recoil * 3), PALETTE.ketchupLight, 4);
  }
};

const drawMoodMarks = (ctx: Ctx, face: MascotFace, frame: number) => {
  if (face === "happy") {
    [
      { x: 36, y: 90 },
      { x: 226, y: 66 },
      { x: 232, y: 160 },
    ].forEach(({ x, y }, index) => {
      drawShape(ctx, star(x, y - Math.sin(frame * 0.2 + index) * 8, 17, frame * 0.06), PALETTE.white, 4);
    });
  }
  if (face === "hurt") {
    strokeShape(ctx, new Path2D("M30 120l-22 -10M36 92l-16 -18M224 118l22 -10M218 90l16 -18"), OUTLINE);
  }
};

// Des coulées sous les yeux et des larmes qui giclent de chaque côté, par-dessus toutes ses têtes.
const drawTears = (ctx: Ctx, frame: number) => {
  EYES.forEach((eyeX, eye) => {
    const side = eye === 0 ? -1 : 1;
    drawLimb(ctx, new Path2D(`M${eyeX + side * 6} 199q${side * 20} 12 ${side * 16} 50`), PALETTE.tear, 11, 4);
    // Les larmes d'un œil partent un peu après celles de l'autre.
    drawSpurtingTears(ctx, { eyeX, side, frame: frame + eye * 4 });
  });
};

const drawSpurtingTears = (ctx: Ctx, { eyeX, side, frame }: { eyeX: number; side: number; frame: number }) => {
  [0, 1, 2].forEach((tear) => {
    const flown = ((frame + tear * 9) % 27) / 27;
    const x = eyeX + side * (18 + flown * 90);
    const y = 186 - Math.sin(flown * Math.PI) * 45 + flown * 40;
    drawShape(ctx, ellipse(x, y, 12 - flown * 4), PALETTE.tear, 4);
  });
};

const drawDizzyStars = (ctx: Ctx, frame: number) => {
  [0, 1, 2].forEach((index) => {
    const angle = frame * 0.07 + (index * 2 * Math.PI) / 3;
    drawShape(ctx, star(-150 + Math.cos(angle) * 60, -130 + Math.sin(angle) * 20, 18, frame * 0.1), PALETTE.page, 5);
  });
};
