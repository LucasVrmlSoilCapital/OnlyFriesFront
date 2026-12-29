import { EnemyKind } from "../../../game";
import { EnemyFace } from "../scene";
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
}

interface Vegetable {
  scale: number;
  shadowWidth: number;
  /** La vitesse des jambes. */
  pace: number;
  draw: (ctx: Ctx, pose: VegetablePose, stride: number) => void;
}

const STUCK_PACE_FACTOR = 0.35;

// Les pieds d'un légume sont en (0, 0).
export const drawVegetable = (ctx: Ctx, kind: EnemyKind, pose: VegetablePose) => {
  const { scale, shadowWidth, pace, draw } = VEGETABLES[kind];
  const time = pose.frame + pose.seed * 17;
  const stepTime = time * pace * (pose.isStuck ? STUCK_PACE_FACTOR : 1);
  const stride = pose.isWalking ? Math.sin(stepTime) : 0;
  const hop = pose.isWalking && !pose.isStuck ? Math.abs(Math.cos(stepTime)) * 12 : 0;
  const breath = Math.sin(time * 0.09) * 0.028;
  const recoil = pose.face === "hurt" ? 0.16 : 0;
  const shiver = pose.face === "charging" || pose.face === "hurt" ? Math.sin(time * 2.4) * 5 : 0;

  withTransform(
    ctx,
    () => {
      ctx.translate(pose.x, pose.y);
      fillShape(ctx, ellipse(0, 0, shadowWidth, shadowWidth / 3), SHADOW);
      ctx.scale(scale * pose.facing, scale);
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

const drawBroccoli = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const swing = stride * 16 + Math.sin(pose.frame * 0.12) * 6;
  drawShape(ctx, new Path2D("M-52 -148L52 -148Q46 -88 58 -52Q0 -28 -58 -52Q-46 -88 -52 -148Z"), PALETTE.stem);

  const florets = [
    ellipse(-76, -158, 44),
    ellipse(-48, -210, 46),
    ellipse(6, -234, 52),
    ellipse(60, -208, 46),
    ellipse(80, -156, 42),
    ellipse(30, -162, 46),
    ellipse(-28, -166, 46),
  ];
  drawBlob(ctx, florets, PALETTE.broccoli);
  strokeShape(
    ctx,
    new Path2D("M-92 -168q8 -20 26 -16M-56 -230q14 -18 34 -8M10 -266q22 -6 32 12M70 -224q18 2 20 22M-20 -196q12 -14 28 -4M42 -184q14 -8 24 6"),
    7,
    PALETTE.broccoliLight,
  );

  drawVegetableFace(ctx, pose, { y: -108, spread: 24, size: 1.05 });
  drawFist(ctx, `M-52 -92Q-86 -86 ${-92 - swing / 2} ${-112 + swing}`, { x: -92 - swing / 2, y: -112 + swing }, PALETTE.stem);
  drawFist(ctx, `M52 -92Q86 -86 ${94 - swing / 2} ${-112 - swing}`, { x: 94 - swing / 2, y: -112 - swing }, PALETTE.stem);
};

const drawCarrot = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const sway = Math.sin(pose.frame * 0.2) * 0.14 - stride * 0.1;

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
  const flap = Math.sin(pose.frame * 0.13) * 8 + stride * 10;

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

// Le Roi Chou : un gros chou de Bruxelles en couches de feuilles, couronné.
const drawSprout = (ctx: Ctx, pose: VegetablePose, stride: number) => {
  const flex = Math.sin(pose.frame * 0.1) * 5 + stride * 12;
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

  drawCrown(ctx, Math.sin(pose.frame * 0.07) * 0.06 + (pose.face === "hurt" ? 0.35 : 0));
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

const VEGETABLES: Record<EnemyKind, Vegetable> = {
  broccoli: { scale: 0.43, shadowWidth: 36, pace: 0.16, draw: drawBroccoli },
  carrot: { scale: 0.35, shadowWidth: 22, pace: 0.42, draw: drawCarrot },
  corn: { scale: 0.39, shadowWidth: 27, pace: 0.26, draw: drawCorn },
  sprout: { scale: 0.62, shadowWidth: 68, pace: 0.11, draw: drawSprout },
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
  const look = Math.sin(frame * 0.05) * 2;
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
    drawBrows(ctx, spread, Math.sin(frame * 0.11) * 2);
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
    const wag = Math.sin(frame * 0.35) * 8;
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
      const turn = frame * 0.12 * side;
      fillShape(ctx, ellipse(side * spread + Math.cos(turn) * 6, Math.sin(turn) * 6, 6.5), INK);
      drawShape(ctx, new Path2D(`M${side * spread - 18} -2q18 -26 36 0z`), PALETTE.stem, 5);
    });
    drawBrows(ctx, spread, -12);
    strokeShape(ctx, new Path2D("M-26 36q7 -10 13 0t13 0t13 0t13 0"), 6);
    // Une giclée de mayonnaise sur le front, qui coule.
    const drip = 8 + Math.abs(Math.sin(frame * 0.06)) * 16;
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
    drawShape(ctx, star(spread + 40, -30, 17, frame * 0.2), PALETTE.page, 5);
  },
};

const drawBossEyes = (ctx: Ctx, frame: number, pupil: number) => {
  const look = Math.sin(frame * 0.04) * 4;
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

const BOSS_TEETH = "M-52 36Q0 20 52 36Q44 80 0 82Q-44 80 -52 36Z";

const drawBossMouth = (ctx: Ctx) => {
  drawShape(ctx, new Path2D(BOSS_TEETH), INK, 6);
  drawShape(ctx, new Path2D("M-48 37l12 20l12 -23l12 21l12 -23l12 23l12 -21l12 23l12 -20q-48 -15 -96 0z"), PALETTE.white, 3);
  drawShape(ctx, new Path2D("M-34 72l10 -17l12 19l12 -18l12 18l12 -19l10 17q-34 16 -68 0z"), PALETTE.white, 3);
};

const BOSS_FACES: Record<EnemyFace, (ctx: Ctx, frame: number) => void> = {
  angry: (ctx, frame) => {
    drawBossEyes(ctx, frame, 11);
    drawBossBrow(ctx, Math.sin(frame * 0.09) * 4);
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
    const wag = Math.sin(frame * 0.3) * 12;
    drawShape(ctx, new Path2D(`M-20 56Q${-30 + wag} 118 ${4 + wag} 112Q${34 + wag} 106 22 56Z`), PALETTE.cheek, 6);
    strokeShape(ctx, new Path2D(`M2 62q${wag / 2} 20 ${wag} 36`), 4);
  },
  // Les joues gonflées, les yeux exorbités, la fumée aux oreilles : la salve arrive.
  charging: (ctx, frame) => {
    drawBossEyes(ctx, frame * 8, 6);
    drawBossBrow(ctx, 8);
    const swell = 1 + Math.sin(frame * 0.6) * 0.08;
    [-1, 1].forEach((side) => drawShape(ctx, ellipse(side * 58, 48, 34 * swell, 30 * swell), PALETTE.ketchupLight, 6));
    drawShape(ctx, ellipse(0, 54, 19 * swell), INK, 7);
    [-1, 1].forEach((side) => {
      const rise = (frame * 2) % 26;
      drawBlob(ctx, [ellipse(side * 122, -10 - rise, 15), ellipse(side * 138, -24 - rise, 11)], PALETTE.paper, 3);
    });
  },
  stuck: (ctx, frame) => {
    [-1, 1].forEach((side) => {
      drawShape(ctx, ellipse(side * 36, 0, 27, 23), PALETTE.gold, 6);
      strokeShape(ctx, ellipse(side * 36, 2, 13, 11, frame * 0.1), 4);
      fillShape(ctx, ellipse(side * 36 + Math.cos(frame * 0.2) * 5, 2, 5), INK);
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
    drawShape(ctx, star(96, -54, 26, frame * 0.2), PALETTE.page, 6);
  },
};

const drawBossFace = (ctx: Ctx, { face, frame }: VegetablePose) => {
  withTransform(
    ctx,
    () => ctx.translate(8, -168),
    () => BOSS_FACES[face](ctx, frame),
  );
};
