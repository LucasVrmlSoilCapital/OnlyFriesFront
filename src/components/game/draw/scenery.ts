import type { ParseKeys } from "i18next";
import { MAP, Point, Prop } from "../../../game";
import { BACKDROP_AREA } from "../camera";
import { drawFields } from "./fields";
import { ISO_SCALE, toView } from "../projection";
import { drawRailway, drawTrain } from "./railway";
import { flatQuad, wallAlongX, wallAlongY } from "./walls";
import { KeptDrawing, SpriteBox, SpriteCache } from "./spriteCache";
import { Ctx, drawLimb, drawShape, ellipse, fillShape, noise, PALETTE, polygon, roundedBox, strokeShape, withTransform, SHADOW } from "./pen";
import { i18n } from "../../../i18n";

// The color of the sidewalk around the square.
const STREET_COLOR = "#B98C63";

// The outline of the scenery, in pixels: the characters have the same.
const LINE = 2.5;

// A radius on the map becomes an ellipse: its horizontal half, then half of that in height.
export const FLOOR_RADIUS = ISO_SCALE * Math.SQRT2;

const TILES_PER_SIDE = 20;
const CURB_HEIGHT = 18;
const STAND = { backX: -140, frontX: -14, nearY: 1270, farY: 820, height: 150 };
// The area of the friterie on the map drawing, awning and chimney included.
const STAND_BOX = { left: -950, right: -480, top: -10, bottom: 460 };
const CHIMNEY = { x: -90, y: 900 };
const GARLAND_POSTS = [40, 500, 1000, 1500, 1960];
// The left edge post that holds the friterie's bunting.
const PENNANT_POST = { x: -30, y: 520 };
const GARLAND_Y = -40;

interface Board {
  /** The position of the sign on the map, at the edge of the square. */
  position: Point;
  /** The back edge it follows: on the left, the text rises to the right, on the right it goes down. */
  edge: "left" | "right";
  width: number;
  fill: string;
  ink: string;
  /** The text of the board, one line of the board per line of the text. */
  textKey: ParseKeys;
  fontSize: number;
  firstLineY: number;
  lineHeight: number;
  /** The last line struck through: the house serves no salad. */
  strikesLastLine?: boolean;
}

const MENU_BOARD: Board = {
  position: { x: 850, y: -30 },
  edge: "right",
  width: 132,
  fill: "#3E4A41",
  ink: PALETTE.paper,
  textKey: "game.signs.menuBoard",
  fontSize: 17,
  firstLineY: -116,
  lineHeight: 24,
  strikesLastLine: true,
};

// The other signs have three lines in the same height.
const JOKE_BOARD = { width: 170, fontSize: 18, firstLineY: -116, lineHeight: 24 };

const BOARDS: Board[] = [
  MENU_BOARD,
  { ...JOKE_BOARD, position: { x: -30, y: 1540 }, edge: "left", fill: PALETTE.block, ink: PALETTE.ink, textKey: "game.signs.vegetableOfTheDayBoard" },
  { ...JOKE_BOARD, position: { x: 1350, y: -30 }, edge: "right", fill: PALETTE.paper, ink: PALETTE.ketchup, textKey: "game.signs.noVitaminsBoard" },
  { ...JOKE_BOARD, width: 186, position: { x: -30, y: 260 }, edge: "left", fill: "#3E4A41", ink: PALETTE.paper, textKey: "game.signs.fiveADayBoard" },
  // At the edge of the cover crop strip, far enough from the square not to cover it.
  { ...JOKE_BOARD, position: { x: 870, y: 2250 }, edge: "right", fill: PALETTE.paper, ink: PALETTE.ink, textKey: "game.signs.livingSoilBoard", firstLineY: -105, lineHeight: 30 },
  { ...JOKE_BOARD, position: { x: 330, y: -30 }, edge: "right", fill: PALETTE.block, ink: PALETTE.ink, textKey: "game.signs.saladBoard" },
];

// The area of each prop around its foot, and the time after which its movement repeats,
// in ticks: zero for a prop that does not move.
const PROP_PICTURES: Record<Prop["kind"], { box: SpriteBox; loopTicks: number }> = {
  barrel: { box: { left: -60, right: 70, top: -100, bottom: 40 }, loopTicks: 0 },
  table: { box: { left: -75, right: 80, top: -100, bottom: 45 }, loopTicks: 40 },
  sacks: { box: { left: -90, right: 90, top: -100, bottom: 50 }, loopTicks: 0 },
  crates: { box: { left: -70, right: 70, top: -100, bottom: 45 }, loopTicks: 0 },
  fountain: { box: { left: -95, right: 100, top: -150, bottom: 55 }, loopTicks: 45 },
};
const PROP_TICKS_PER_POSE = 2;

const COBBLE = { width: 44, rowHeight: 23 };
const HOUSE_COLORS = ["#C8664A", "#E9C9A0", "#D99A4E", "#9DB39A", "#8FAEBB", "#B9785C"];

/** Everything that never moves: drawn only once, one game after another. */
export const backdropParts = (): ((ctx: Ctx) => void)[] => [drawStreet, drawHouses, drawRailway, drawFields, drawSquare, drawFence, drawStreetItems];

/** What is redrawn every frame, behind the characters. */
export const drawLiveDecor = (ctx: Ctx, spriteCache: SpriteCache, frame: number) => {
  // The train first: the friterie partly hides it.
  drawTrain(ctx, spriteCache, frame);
  // The friterie and the signs do not move: one image of each is kept.
  spriteCache.draw(ctx, keptStand(), { x: 0, y: 0, isMirrored: false });
  drawGarland(ctx, frame);
  drawPennants(ctx, frame);
  drawSteam(ctx, frame);
  BOARDS.forEach((board) => drawKeptBoard(ctx, spriteCache, board));
};

/** A prop on the square, which stops the mascot, the vegetables and the shots. */
export const drawProp = (ctx: Ctx, spriteCache: SpriteCache, prop: Prop, frame: number) =>
  spriteCache.draw(ctx, keptProp(prop, frame), { ...toView(prop.position), isMirrored: false });

/** The friterie, the signs and the props of the square in each of their poses, to draw them ahead of time. */
export const sceneryDrawings = (): KeptDrawing[] => [keptStand(), ...BOARDS.map(keptBoard), ...MAP.props.flatMap(propPosesOf)];

const keptProp = ({ kind, position, radius }: Prop, frame: number): KeptDrawing => {
  const width = radius * FLOOR_RADIUS;
  const sauce = position.x < MAP.width / 2 ? "ketchup" : "mayo";
  const { box, loopTicks } = PROP_PICTURES[kind];
  const poseTime = loopTicks === 0 ? 0 : (frame % loopTicks) - (frame % loopTicks) % PROP_TICKS_PER_POSE;
  const key = [kind, width, kind === "barrel" ? sauce : "", poseTime].join(" ");
  const paint = (spriteCtx: Ctx) => {
    fillShape(spriteCtx, ellipse(6, 4, width * 1.08, width * 0.54), SHADOW);
    switch (kind) {
      case "barrel":
        return drawSauceBarrel(spriteCtx, width, sauce);
      case "table":
        return drawTable(spriteCtx, width, poseTime);
      case "sacks":
        return drawSackPile(spriteCtx, width);
      case "crates":
        return drawCrateStack(spriteCtx, width);
      case "fountain":
        return drawSauceFountain(spriteCtx, width, poseTime);
    }
  };

  return { key, box, paint };
};

const propPosesOf = (prop: Prop): KeptDrawing[] => {
  const poseCount = Math.max(1, Math.ceil(PROP_PICTURES[prop.kind].loopTicks / PROP_TICKS_PER_POSE));

  return Array.from({ length: poseCount }, (_, index) => keptProp(prop, index * PROP_TICKS_PER_POSE));
};

const keptStand = (): KeptDrawing => ({ key: "stand", box: STAND_BOX, paint: drawStand });

const drawKeptBoard = (ctx: Ctx, spriteCache: SpriteCache, board: Board) =>
  spriteCache.draw(ctx, keptBoard(board), { ...toView(board.position), isMirrored: false });

const keptBoard = (board: Board): KeptDrawing => {
  const atOrigin = { ...board, position: { x: 0, y: 0 } };

  return { key: board.textKey, box: boardBox(board), paint: (ctx) => drawBoard(ctx, atOrigin) };
};

// The sign tilts with its edge: its right side rises or drops by half its width.
const boardBox = ({ width, edge }: Board): SpriteBox => {
  const rise = width / 2;

  return { left: -10, right: width + 10, top: -150 - (edge === "left" ? rise : 0), bottom: 10 + (edge === "right" ? rise : 0) };
};

const drawStreet = (ctx: Ctx) => {
  const { x, y, width, height } = BACKDROP_AREA;
  ctx.fillStyle = STREET_COLOR;
  ctx.fillRect(x, y, width, height);

  for (let row = 0; row * COBBLE.rowHeight < height; row++) {
    drawCobbleRow(ctx, row);
  }
};

// Rows of gabled houses: on the left beyond the railway, on the right behind the fence.
const drawHouses = (ctx: Ctx) => {
  for (let index = 0; index < 22; index++) {
    const fromY = -1000 + index * 170;
    drawHouse(ctx, index, (along, height) => viewPointAt(-640, fromY + along, height));
  }
  // The right row stops before the track.
  for (let index = 0; index < 16; index++) {
    const fromX = -180 + index * 180;
    drawHouse(ctx, index + 4, (along, height) => viewPointAt(fromX + along, -270, height));
  }
};

const drawSquare = (ctx: Ctx) => {
  // The border: the thickness of the square on its two front edges.
  const nearLeft = viewPointAt(0, MAP.height);
  const near = viewPointAt(MAP.width, MAP.height);
  const nearRight = viewPointAt(MAP.width, 0);
  const down = ({ x, y }: Point) => ({ x, y: y + CURB_HEIGHT });
  drawShape(ctx, polygon([nearLeft, near, down(near), down(nearLeft)]), PALETTE.curb, LINE);
  drawShape(ctx, polygon([near, nearRight, down(nearRight), down(near)]), "#8E6240", LINE);

  for (let column = 0; column < TILES_PER_SIDE; column++) {
    drawTileColumn(ctx, column);
  }
  for (let speck = 0; speck < 360; speck++) {
    const place = viewPointAt(noise(speck, 1) * (MAP.width - 40) + 20, noise(speck, 2) * (MAP.height - 40) + 20);
    fillShape(ctx, ellipse(place.x, place.y, 2 + noise(speck, 3) * 3, 1 + noise(speck, 3) * 1.5), "#D4B47C");
  }

  drawFloorEmblem(ctx);
  strokeShape(ctx, flatQuad(0, MAP.width, 0, MAP.height), LINE + 1);
};

// The white fence of the back right edge.
const drawFence = (ctx: Ctx) => {
  [18, 42].forEach((height) => drawShape(ctx, wallAlongX(-18, 0, MAP.width, height, height + 7), PALETTE.paper, LINE));
  for (let x = 12; x < MAP.width; x += 42) {
    const picket = polygon([viewPointAt(x, -16, 0), viewPointAt(x + 20, -16, 0), viewPointAt(x + 20, -16, 52), viewPointAt(x + 10, -16, 64), viewPointAt(x, -16, 52)]);
    drawShape(ctx, picket, PALETTE.paper, LINE);
  }
};

const drawStand = (ctx: Ctx) => {
  const { backX, frontX, nearY, farY, height } = STAND;
  drawShape(ctx, wallAlongX(nearY, backX, frontX, 0, height), "#E4C993", LINE);
  drawShape(ctx, wallAlongY(frontX, farY, nearY, 0, height), PALETTE.block, LINE);
  drawShape(ctx, flatQuad(backX, frontX, farY, nearY, height), "#C9A56B", LINE);
  drawShape(ctx, wallAlongY(frontX, farY, nearY, 0, 26), PALETTE.ketchup, LINE);

  // The serving window, its sauce pots and the fry cook.
  drawShape(ctx, wallAlongY(frontX, farY + 70, nearY - 70, 58, 116), "#4A2A18", LINE);
  drawCook(ctx);
  drawShape(ctx, wallAlongY(frontX + 16, farY + 56, nearY - 56, 50, 60), PALETTE.wood, LINE);
  [PALETTE.ketchup, PALETTE.page, PALETTE.paper].forEach((sauce, index) => {
    const pot = viewPointAt(frontX + 8, farY + 100 + index * 45, 60);
    drawShape(ctx, roundedBox(pot.x - 7, pot.y - 22, 14, 22, 5), sauce, LINE);
    drawShape(ctx, roundedBox(pot.x - 2, pot.y - 29, 4, 8, 1), sauce, LINE);
  });

  drawAwning(ctx);
  drawSign(ctx);
  drawShape(ctx, wallAlongY(CHIMNEY.x, CHIMNEY.y - 30, CHIMNEY.y + 30, height, height + 52), PALETTE.steel, LINE);
};

// Potato sacks, crates and cones on the sidewalk of the two front edges.
const drawStreetItems = (ctx: Ctx) => {
  [
    { x: 420, y: 2110, size: 1 },
    { x: 500, y: 2150, size: 0.85 },
    { x: 360, y: 2160, size: 0.9 },
    { x: 2100, y: 1420, size: 1 },
    { x: 2150, y: 1340, size: 0.85 },
    { x: 2130, y: 2040, size: 1 },
    { x: 180, y: 2130, size: 0.9 },
    { x: 2140, y: 160, size: 0.9 },
  ].forEach(({ x, y, size }) => {
    const place = viewPointAt(x, y);
    drawSack(ctx, place.x, place.y, size);
  });

  [
    { x: 1250, y: 2100 },
    { x: 1360, y: 2090 },
    { x: 2090, y: 420 },
    { x: 2100, y: 520 },
    { x: 1900, y: 2150 },
    { x: 2180, y: 1800 },
    { x: 700, y: 2180 },
  ].forEach(({ x, y }) => {
    const place = viewPointAt(x, y);
    drawCrate(ctx, place.x, place.y);
  });

  [
    { x: 850, y: 2090 },
    { x: 1700, y: 2090 },
    { x: 2090, y: 960 },
    { x: 2080, y: 2150 },
    { x: 100, y: 2080 },
  ].forEach(({ x, y }) => {
    const place = viewPointAt(x, y);
    drawCone(ctx, place.x, place.y);
  });
};

const drawCrate = (ctx: Ctx, x: number, y: number) => {
  drawShape(ctx, roundedBox(x - 32, y - 14, 64, 34, 4), PALETTE.wood, LINE);
  strokeShape(ctx, new Path2D(`M${x - 30} ${y - 2}h60M${x - 30} ${y + 9}h60`), 2, PALETTE.woodDark);
  [-18, 0, 18].forEach((offset) => drawShape(ctx, roundedBox(x + offset - 6, y - 30, 12, 18, 4), PALETTE.ketchup, LINE));
};

const drawCone = (ctx: Ctx, x: number, y: number) => {
  drawShape(ctx, polygon([{ x: x - 18, y }, { x, y: y - 44 }, { x: x + 18, y }]), PALETTE.arm, LINE);
  drawShape(ctx, roundedBox(x - 26, y - 4, 52, 9, 3), PALETTE.arm, LINE);
  strokeShape(ctx, new Path2D(`M${x - 10} ${y - 18}h20`), 7, PALETTE.paper);
};

const drawGarland = (ctx: Ctx, frame: number) => {
  GARLAND_POSTS.forEach((x) => {
    drawLimb(ctx, new Path2D(`M${viewPointAt(x, GARLAND_Y).x} ${viewPointAt(x, GARLAND_Y).y}v-112`), PALETTE.woodDark, 5, LINE);
  });

  GARLAND_POSTS.slice(1).forEach((to, span) => {
    const from = GARLAND_POSTS[span];
    const start = viewPointAt(from, GARLAND_Y, 110);
    const end = viewPointAt(to, GARLAND_Y, 110);
    const sag = 34 + Math.sin(frame * 0.03 + span) * 3;
    strokeShape(ctx, new Path2D(`M${start.x} ${start.y}Q${(start.x + end.x) / 2} ${(start.y + end.y) / 2 + sag * 2} ${end.x} ${end.y}`), 2);

    for (let bulb = 1; bulb < 7; bulb++) {
      const ratio = bulb / 7;
      const x = start.x + (end.x - start.x) * ratio;
      const y = start.y + (end.y - start.y) * ratio + 4 * sag * ratio * (1 - ratio) + 7;
      const isBright = Math.sin(frame * 0.05 + bulb * 1.9 + span * 3) > 0;
      const color = [PALETTE.ketchup, PALETTE.page, PALETTE.leafLight][(bulb + span) % 3];
      if (isBright) {
        fillShape(ctx, ellipse(x, y, 13), "rgba(255, 244, 190, 0.45)");
      }
      drawShape(ctx, ellipse(x, y, 5, 7), isBright ? color : "#B7A080", 2);
    }
  });
};

// The bunting between the friterie roof and a post on the left edge.
const drawPennants = (ctx: Ctx, frame: number) => {
  const start = viewPointAt(STAND.frontX, STAND.farY, STAND.height + 62);
  const end = viewPointAt(PENNANT_POST.x, PENNANT_POST.y, 112);
  const foot = viewPointAt(PENNANT_POST.x, PENNANT_POST.y);
  drawLimb(ctx, new Path2D(`M${foot.x} ${foot.y}v-112`), PALETTE.woodDark, 5, LINE);

  for (let index = 0; index < 6; index++) {
    const ratio = (index + 0.5) / 6;
    const x = start.x + (end.x - start.x) * ratio;
    const y = start.y + (end.y - start.y) * ratio + 90 * ratio * (1 - ratio);
    const flutter = Math.sin(frame * 0.11 + index * 1.3) * 5;
    const flag = polygon([{ x: x - 11, y }, { x: x + 11, y: y - 2 }, { x: x + flutter, y: y + 25 }]);
    drawShape(ctx, flag, index % 2 === 0 ? PALETTE.ketchup : PALETTE.page, 2);
  }
  strokeShape(ctx, new Path2D(`M${start.x} ${start.y}Q${(start.x + end.x) / 2} ${(start.y + end.y) / 2 + 45} ${end.x} ${end.y}`), 2);
};

const drawSteam = (ctx: Ctx, frame: number) => {
  const mouth = viewPointAt(CHIMNEY.x, CHIMNEY.y, STAND.height + 56);

  [0, 1, 2, 3].forEach((index) => {
    const age = ((frame + index * 35) % 140) / 140;
    const x = mouth.x + Math.sin(age * 5 + index) * 8 + age * 26;
    fillShape(ctx, ellipse(x, mouth.y - age * 90, 7 + age * 15), `rgba(255, 251, 239, ${0.75 * (1 - age)})`);
  });
};

const drawBoard = (ctx: Ctx, { position, edge, width, fill, ink, textKey, fontSize, firstLineY, lineHeight, strikesLastLine }: Board) => {
  const base = toView(position);
  const slope = edge === "right" ? 0.5 : -0.5;
  withTransform(
    ctx,
    () => {
      ctx.translate(base.x, base.y);
      ctx.transform(1, slope, 0, 1, 0, 0);
    },
    () => {
      [10, width - 20].forEach((post) => drawShape(ctx, roundedBox(post, -70, 9, 70, 2), PALETTE.wood, LINE));
      drawShape(ctx, roundedBox(0, -140, width, 90, 8), fill, LINE);
      ctx.fillStyle = ink;
      ctx.font = `${fontSize}px "Lilita One", sans-serif`;
      ctx.textAlign = "center";
      const lines = i18n.t(textKey).split("\n");
      lines.forEach((line, index) => ctx.fillText(line, width / 2, firstLineY + index * lineHeight, width - 12));
      if (strikesLastLine) {
        strokeShape(ctx, new Path2D("M22 -75L110 -73"), 2, PALETTE.ketchup);
      }
    },
  );
};

const drawSauceBarrel = (ctx: Ctx, width: number, sauce: "ketchup" | "mayo") => {
  const depth = width / 2;
  const height = 66;
  const color = sauce === "ketchup" ? PALETTE.ketchup : PALETTE.page;
  const body = new Path2D(
    `M${-width} ${-height}Q${-width - 8} ${-height / 2} ${-width} 0A${width} ${depth} 0 0 0 ${width} 0Q${width + 8} ${-height / 2} ${width} ${-height}Z`,
  );
  drawShape(ctx, body, color, LINE);
  [-height + 12, -10].forEach((band) => {
    strokeShape(ctx, new Path2D(`M${-width - 3} ${band}Q0 ${band + depth * 1.3} ${width + 3} ${band}`), 7);
    strokeShape(ctx, new Path2D(`M${-width - 3} ${band}Q0 ${band + depth * 1.3} ${width + 3} ${band}`), 3, PALETTE.steel);
  });
  drawShape(ctx, ellipse(0, -height, width, depth), PALETTE.steel, LINE);
  drawShape(ctx, ellipse(0, -height, width - 7, depth - 4), color, LINE);
  // A drip of sauce over the edge.
  drawShape(ctx, new Path2D(`M${-width * 0.6} ${-height + 12}q6 2 8 16q4 8 9 0q0 -14 8 -12q4 -6 -2 -9z`), color, LINE);

  drawShape(ctx, roundedBox(-width * 0.72, -height / 2 - 3, width * 1.44, 22, 6), PALETTE.paper, LINE);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '16px "Lilita One", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(i18n.t(`game.signs.${sauce}Barrel`), 0, -height / 2 + 9, width * 1.3);
};

const drawTable = (ctx: Ctx, width: number, frame: number) => {
  const depth = width / 2;
  const top = -42;
  drawShape(ctx, ellipse(0, 0, width * 0.42, depth * 0.42), PALETTE.woodDark, LINE);
  drawShape(ctx, roundedBox(-8, top, 16, -top, 4), PALETTE.wood, LINE);
  drawShape(ctx, ellipse(0, top + 8, width, depth), PALETTE.woodDark, LINE);

  const cloth = ellipse(0, top, width, depth);
  drawShape(ctx, cloth, PALETTE.paper, LINE);
  withTransform(
    ctx,
    () => ctx.clip(cloth),
    () => {
      for (let line = -3; line <= 3; line++) {
        strokeShape(ctx, new Path2D(`M${line * 30 - 50} ${top - 35}l100 70M${line * 30 + 50} ${top - 35}l-100 70`), 8, "rgba(212, 46, 23, 0.45)");
      }
    },
  );
  strokeShape(ctx, cloth, LINE);

  // A forgotten fry cone and two cups.
  [-14, -4, 6].forEach((x, index) => {
    drawShape(ctx, roundedBox(x - 5, top - 42 + (index % 2) * 6, 9, 24, 3), PALETTE.fry, LINE);
  });
  drawShape(ctx, polygon([{ x: -22, y: top - 24 }, { x: 16, y: top - 24 }, { x: -3, y: top + 4 }]), PALETTE.cone, LINE);
  [-34, 30].forEach((x) => {
    drawShape(ctx, polygon([{ x: x - 9, y: top - 20 }, { x: x + 9, y: top - 20 }, { x: x + 6, y: top + 6 }, { x: x - 6, y: top + 6 }]), PALETTE.ketchup, LINE);
    // The bubbles rise 16 pixels once per table loop.
    const bubble = ((frame * 16) / PROP_PICTURES.table.loopTicks + x) % 16;
    fillShape(ctx, ellipse(x, top - 22 - bubble, 2), PALETTE.paper);
  });
};

// A pile of three sacks, two on the ground and one on top.
const drawSackPile = (ctx: Ctx, width: number) => {
  const size = width / 52;
  drawPlainSack(ctx, -width * 0.45, -20 * size, size * 0.8);
  drawPlainSack(ctx, width * 0.45, -18 * size, size * 0.8);
  drawSack(ctx, 0, -40 * size, size * 0.85);
};

// Stacked crates of sauce bottles.
const drawCrateStack = (ctx: Ctx, width: number) => {
  withTransform(
    ctx,
    () => ctx.scale(width / 46, width / 46),
    () => {
      drawCrate(ctx, -14, -14);
      drawCrate(ctx, 14, -6);
      drawCrate(ctx, 0, -40);
    },
  );
};

// A ketchup fountain: a stone basin, a bowl in the middle and jets falling back.
const drawSauceFountain = (ctx: Ctx, width: number, frame: number) => {
  const depth = width / 2;
  const rim = -24;
  drawShape(ctx, new Path2D(`M${-width} ${rim}V0A${width} ${depth} 0 0 0 ${width} 0V${rim}Z`), PALETTE.steel, LINE);
  drawShape(ctx, ellipse(0, rim, width, depth), PALETTE.paper, LINE);
  drawShape(ctx, ellipse(0, rim, width - 10, depth - 6), PALETTE.ketchup, LINE);
  [0, 1].forEach((ripple) => {
    // Two rings offset by one fountain loop: after one loop, one has taken the place of the other.
    const { loopTicks } = PROP_PICTURES.fountain;
    const age = ((frame + ripple * loopTicks) % (2 * loopTicks)) / (2 * loopTicks);
    strokeShape(ctx, ellipse(0, rim, 16 + age * (width - 30), 8 + age * (depth - 16)), 2, PALETTE.ketchupLight);
  });

  drawShape(ctx, roundedBox(-9, rim - 58, 18, 60, 6), PALETTE.steel, LINE);
  drawShape(ctx, ellipse(0, rim - 58, 30, 12), PALETTE.paper, LINE);
  drawShape(ctx, ellipse(0, rim - 60, 23, 8), PALETTE.ketchup, LINE);

  // One round trip per fountain loop.
  const spurt = 30 + Math.sin((frame * 2 * Math.PI) / PROP_PICTURES.fountain.loopTicks) * 6;
  [-1, 1].forEach((side) => {
    const jet = new Path2D(`M0 ${rim - 64}Q${side * 26} ${rim - 64 - spurt} ${side * 46} ${rim - 6}`);
    drawLimb(ctx, jet, PALETTE.ketchup, 4, 2);
  });
  drawShape(ctx, ellipse(0, rim - 68 - spurt / 3, 7, spurt / 3), PALETTE.ketchup, LINE);
};

const drawCobbleRow = (ctx: Ctx, row: number) => {
  for (let column = 0; column * COBBLE.width < BACKDROP_AREA.width; column++) {
    const x = BACKDROP_AREA.x + column * COBBLE.width + (row % 2) * (COBBLE.width / 2) + noise(row, column) * 6;
    const y = BACKDROP_AREA.y + row * COBBLE.rowHeight + noise(column, row) * 5;
    const shade = noise(row * 3, column * 7) > 0.5 ? "#C2966C" : "#AD825B";
    fillShape(ctx, ellipse(x, y, 18, 9), shade);
  }
};

const drawHouse = (ctx: Ctx, index: number, place: (along: number, height: number) => Point) => {
  const width = 164;
  const height = 120 + noise(index, 5) * 70;
  const facade = polygon([
    place(0, 0),
    place(width, 0),
    place(width, height),
    place(width * 0.8, height),
    place(width * 0.8, height + 24),
    place(width * 0.62, height + 24),
    place(width * 0.62, height + 48),
    place(width * 0.38, height + 48),
    place(width * 0.38, height + 24),
    place(width * 0.2, height + 24),
    place(width * 0.2, height),
    place(0, height),
  ]);
  drawShape(ctx, facade, HOUSE_COLORS[index % HOUSE_COLORS.length], LINE);

  for (let floor = 28; floor < height - 30; floor += 52) {
    drawHouseFloor(ctx, place, { index, floor, width });
  }
};

const viewPointAt = (x: number, y: number, height = 0): Point => toView({ x, y }, height);

const drawTileColumn = (ctx: Ctx, column: number) => {
  const side = MAP.width / TILES_PER_SIDE;

  for (let row = 0; row < TILES_PER_SIDE; row++) {
    const tile = flatQuad(column * side, (column + 1) * side, row * side, (row + 1) * side);
    const shade = (column + row) % 2 === 0 ? PALETTE.paving : "#EDD29E";
    fillShape(ctx, tile, noise(column, row) > 0.82 ? "#E7C98F" : shade);
    strokeShape(ctx, tile, 1.5, "#CFAC74");
  }
};

// A rosette of paving stones in the middle of the square, discreet under the characters.
const drawFloorEmblem = (ctx: Ctx) => {
  const center = viewPointAt(MAP.width / 2, MAP.height / 2);
  const wedges = 16;
  withTransform(
    ctx,
    () => {
      ctx.translate(center.x, center.y);
      ctx.scale(1, 0.5);
      ctx.globalAlpha = 0.45;
    },
    () => {
      fillShape(ctx, ellipse(0, 0, 150), "#E2BE7E");
      for (let index = 0; index < wedges; index += 2) {
        const from = (index / wedges) * 2 * Math.PI;
        const to = ((index + 1) / wedges) * 2 * Math.PI;
        const wedge = new Path2D();
        wedge.moveTo(0, 0);
        wedge.arc(0, 0, 130, from, to);
        fillShape(ctx, wedge, "#D9A95F");
      }
      fillShape(ctx, ellipse(0, 0, 46), PALETTE.paving);
      [150, 130, 46].forEach((radius) => strokeShape(ctx, ellipse(0, 0, radius), 4, PALETTE.curb));
    },
  );
};

// The head of a mustached fry cook behind the serving window.
const drawCook = (ctx: Ctx) => {
  const head = viewPointAt(STAND.frontX, STAND.farY + 270, 80);
  drawShape(ctx, ellipse(head.x, head.y, 17, 19), "#F0C08C", LINE);
  drawShape(ctx, roundedBox(head.x - 16, head.y - 36, 32, 20, 8), PALETTE.white, LINE);
  [-6, 6].forEach((offset) => fillShape(ctx, ellipse(head.x + offset, head.y - 4, 2.5), PALETTE.ink));
  strokeShape(ctx, new Path2D(`M${head.x - 11} ${head.y + 8}q5 -6 11 0q6 -6 11 0`), 4);
};

const drawAwning = (ctx: Ctx) => {
  const { frontX, nearY, farY } = STAND;
  const stripes = 9;
  const stripeWidth = (nearY - farY) / stripes;

  for (let index = 0; index < stripes; index++) {
    const from = farY + index * stripeWidth;
    const to = from + stripeWidth;
    const fill = index % 2 === 0 ? PALETTE.ketchup : PALETTE.block;
    const slope = polygon([viewPointAt(frontX, from, 142), viewPointAt(frontX, to, 142), viewPointAt(frontX + 56, to, 118), viewPointAt(frontX + 56, from, 118)]);
    drawShape(ctx, slope, fill, LINE);

    const left = viewPointAt(frontX + 56, to, 118);
    const right = viewPointAt(frontX + 56, from, 118);
    const scallop = new Path2D(
      `M${left.x} ${left.y}Q${(left.x + right.x) / 2} ${(left.y + right.y) / 2 + 22} ${right.x} ${right.y}Z`,
    );
    drawShape(ctx, scallop, fill, LINE);
  }
};

const drawSign = (ctx: Ctx) => {
  const { frontX, nearY, farY, height } = STAND;
  drawShape(ctx, wallAlongY(frontX, farY + 30, nearY - 30, height + 6, height + 62), PALETTE.page, LINE);

  const start = viewPointAt(frontX, (farY + nearY) / 2, height + 34);
  withTransform(
    ctx,
    () => {
      ctx.translate(start.x, start.y);
      // The text follows the wall: it rises to the right.
      ctx.transform(1, -0.5, 0, 1, 0, 0);
    },
    () => {
      ctx.font = '32px "Lilita One", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = PALETTE.ink;
      const name = i18n.t("game.signs.stand");
      ctx.strokeText(name, 0, 0, 215);
      ctx.fillStyle = PALETTE.paper;
      ctx.fillText(name, 0, 0, 215);
    },
  );
};

const drawSack = (ctx: Ctx, x: number, y: number, size: number) => {
  drawPlainSack(ctx, x, y, size);
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.scale(size, size);
    },
    () => {
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '15px "Lilita One", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(i18n.t("game.signs.sack"), 0, 12);
    },
  );
};

// No inscription: in a pile, only the top sack can be read.
const drawPlainSack = (ctx: Ctx, x: number, y: number, size: number) => {
  withTransform(
    ctx,
    () => {
      ctx.translate(x, y);
      ctx.scale(size, size);
    },
    () => {
      fillShape(ctx, ellipse(0, 30, 46, 12), SHADOW);
      drawShape(ctx, new Path2D("M-24 -30Q-52 4 -38 28Q0 40 38 28Q52 4 24 -30Q10 -20 -24 -30Z"), "#D9B47A", LINE);
      drawShape(ctx, new Path2D("M-24 -30Q-18 -48 -6 -36Q4 -52 14 -36Q28 -44 24 -30Q0 -20 -24 -30Z"), "#C79F63", LINE);
    },
  );
};

const drawHouseFloor = (
  ctx: Ctx,
  place: (along: number, height: number) => Point,
  { index, floor, width }: { index: number; floor: number; width: number },
) => {
  [0.15, 0.6].forEach((start) => {
    const window = polygon([
      place(width * start, floor),
      place(width * (start + 0.25), floor),
      place(width * (start + 0.25), floor + 32),
      place(width * start, floor + 32),
    ]);
    drawShape(ctx, window, noise(index, floor + start) > 0.55 ? "#FFE28A" : "#6E5A55", LINE);
  });
};
