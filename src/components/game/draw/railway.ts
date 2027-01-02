// Behind the friterie: the railway, the small station and the train, on the left edge of the map.
import { toView } from "../projection";
import { TRAIN_LENGTH, trainHeadAt } from "../train";
import { Ctx, drawShape, ellipse, fillShape, noise, PALETTE, roundedBox, strokeShape, withTransform } from "./pen";
import { KeptDrawing, SpriteCache } from "./spriteCache";
import { flatQuad, wallAlongX, wallAlongY } from "./walls";
import { i18n } from "../../../i18n";

const LINE = 2.5;
const TRACK = { fromX: -310, toX: -228, fromY: -1200, toY: 3000 };
const RAIL_XS = [-291, -247];
const PLATFORM = { fromX: -430, toX: -336, fromY: 300, toY: 860, height: 14 };
const STATION = { fromX: -560, toX: -440, fromY: 380, toY: 720, height: 110 };
const CAR_X = { from: -306, to: -234 };
// The area of the two parts of the train around the point that follows its front.
const LOCOMOTIVE_BOX = { left: -200, right: 90, top: -130, bottom: 110 };
const WAGONS_BOX = { left: -540, right: -90, top: -40, bottom: 310 };

interface Box {
  fromX: number;
  toX: number;
  fromY: number;
  toY: number;
  bottom: number;
  top: number;
}

/** What does not move: the ballast, the rails, the platform and the station. */
export const drawRailway = (ctx: Ctx) => {
  drawTrack(ctx);
  drawStation(ctx);
  drawPlatform(ctx);
};

export const drawTrain = (ctx: Ctx, spriteCache: SpriteCache, frame: number) => {
  const head = trainHeadAt(frame);
  if (head === null) {
    return;
  }

  // The locomotive and the wagons keep their image. The smoke and the potatoes move: they are redrawn each
  // time. The order goes from farthest to nearest.
  const place = { ...trainAnchor(head), isMirrored: false };
  spriteCache.draw(ctx, keptLocomotive(), place);
  drawSmoke(ctx, head, frame);
  drawPotatoes(ctx, head + 250, frame);
  spriteCache.draw(ctx, keptWagons(), place);
};

/** The two parts of the train, to draw them ahead of time. */
export const trainDrawings = (): KeptDrawing[] => [keptLocomotive(), keptWagons()];

const keptLocomotive = (): KeptDrawing => ({ key: "locomotive", box: LOCOMOTIVE_BOX, paint: paintFromHead(drawLocomotive) });

const keptWagons = (): KeptDrawing => ({ key: "wagons", box: WAGONS_BOX, paint: paintFromHead(drawWagons) });

const drawTrack = (ctx: Ctx) => {
  const { fromX, toX, fromY, toY } = TRACK;
  drawShape(ctx, flatQuad(fromX, toX, fromY, toY), "#8D7B6C", LINE);
  for (let y = fromY; y < toY; y += 42) {
    drawShape(ctx, flatQuad(fromX + 10, toX - 10, y, y + 18), PALETTE.woodDark, 1.5);
  }
  RAIL_XS.forEach((x) => {
    const rail = new Path2D();
    const start = toView({ x, y: fromY }, 3);
    const end = toView({ x, y: toY }, 3);
    rail.moveTo(start.x, start.y);
    rail.lineTo(end.x, end.y);
    strokeShape(ctx, rail, 6);
    strokeShape(ctx, rail, 3, PALETTE.steel);
  });
};

const drawStation = (ctx: Ctx) => {
  const { fromX, toX, fromY, toY, height } = STATION;
  drawBox(ctx, { fromX, toX, fromY, toY, bottom: 0, top: height }, { front: "#C9785A", side: "#E4A87A", top: "#7F4A26" });
  // The roof overhangs and rises to a point.
  drawBox(ctx, { fromX: fromX - 10, toX: toX + 10, fromY: fromY - 12, toY: toY + 12, bottom: height, top: height + 14 }, { front: "#8E3B26", side: "#A84A2F", top: "#C25A3A" });
  drawBox(ctx, { fromX: fromX + 30, toX: toX - 30, fromY: fromY + 100, toY: toY - 100, bottom: height + 14, top: height + 60 }, { front: "#C9785A", side: "#E4A87A", top: "#C25A3A" });

  // The door and the windows, on the platform side.
  drawShape(ctx, wallAlongY(toX, fromY + 148, fromY + 192, 0, 68), "#4A2A18", LINE);
  [30, 90, 224, 284].forEach((offset) => drawShape(ctx, wallAlongY(toX, fromY + offset, fromY + offset + 30, 34, 70), "#FFE28A", LINE));
  drawStationSign(ctx);
  drawClock(ctx);
};

// A little less than the width of the sign.
const STATION_SIGN_TEXT_WIDTH = 86;

const drawStationSign = (ctx: Ctx) => {
  const { toX, fromY, toY, height } = STATION;
  const middle = (fromY + toY) / 2;
  drawShape(ctx, wallAlongY(toX, middle - 70, middle + 70, height - 32, height - 4), "#2F4E7A", LINE);

  const center = toView({ x: toX, y: middle }, height - 18);
  withTransform(
    ctx,
    () => {
      ctx.translate(center.x, center.y);
      // The text follows the wall: it rises to the right.
      ctx.transform(1, -0.5, 0, 1, 0, 0);
    },
    () => {
      ctx.fillStyle = PALETTE.paper;
      ctx.font = '24px "Lilita One", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(i18n.t("game.signs.station"), 0, 0, STATION_SIGN_TEXT_WIDTH);
    },
  );
};

const drawClock = (ctx: Ctx) => {
  const { toX, fromY, toY, height } = STATION;
  const face = toView({ x: toX, y: (fromY + toY) / 2 }, height + 36);
  drawShape(ctx, ellipse(face.x, face.y, 15), PALETTE.paper, LINE);
  strokeShape(ctx, new Path2D(`M${face.x} ${face.y - 9}V${face.y}h7`), 2.5);
};

const drawPlatform = (ctx: Ctx) => {
  const { fromX, toX, fromY, toY, height } = PLATFORM;
  drawBox(ctx, { fromX, toX, fromY, toY, bottom: 0, top: height }, { front: "#8F8478", side: "#A89C8E", top: "#CFC4B4" });
  strokeShape(ctx, wallAlongY(toX - 16, fromY + 10, toY - 10, height, height), 4, PALETTE.page);
  [fromY + 50, toY - 50].forEach((y) => {
    const foot = toView({ x: fromX + 20, y }, height);
    strokeShape(ctx, new Path2D(`M${foot.x} ${foot.y}v-70`), 6);
    drawShape(ctx, ellipse(foot.x, foot.y - 74, 8, 10), "#FFE28A", LINE);
  });
};

// The point of the drawing that follows the front of the train.
const trainAnchor = (head: number) => toView({ x: CAR_X.from, y: head });

// Draws one part of the train, front at position 0, with the anchor point at (0, 0).
const paintFromHead = (draw: (ctx: Ctx, head: number) => void) => (ctx: Ctx) => {
  const anchor = trainAnchor(0);
  ctx.translate(-anchor.x, -anchor.y);
  draw(ctx, 0);
};

const drawWagons = (ctx: Ctx, head: number) => {
  drawPotatoWagon(ctx, head + 250);
  drawTankWagon(ctx, head + 430);
  drawPassengerCar(ctx, head + 620, head + TRAIN_LENGTH);
};

const drawLocomotive = (ctx: Ctx, head: number) => {
  drawCarBox(ctx, head, head + 150, { bottom: 20, top: 76 }, { front: "#2F5A45", side: "#3E7359", top: "#56906F" });
  drawCarBox(ctx, head + 150, head + 230, { bottom: 20, top: 112 }, { front: "#8E2416", side: PALETTE.ketchup, top: "#7F4A26" });
  drawShape(ctx, wallAlongY(CAR_X.to, head + 166, head + 212, 68, 100), "#FFE28A", LINE);
  drawWheels(ctx, [head + 30, head + 90, head + 190]);

  const chimney = chimneyOf(head);
  drawShape(ctx, roundedBox(chimney.x - 9, chimney.y - 34, 18, 36, 3), PALETTE.ink, LINE);
};

const chimneyOf = (head: number) => toView({ x: -270, y: head + 36 }, 76);

const drawSmoke = (ctx: Ctx, head: number, frame: number) => {
  const chimney = chimneyOf(head);
  [0, 1, 2, 3].forEach((puff) => {
    const age = ((frame + puff * 12) % 48) / 48;
    fillShape(ctx, ellipse(chimney.x - age * 50, chimney.y - 40 - age * 56, 9 + age * 18), `rgba(255, 251, 239, ${0.85 * (1 - age)})`);
  });
};

const drawPotatoes = (ctx: Ctx, fromY: number, frame: number) => {
  for (let potato = 0; potato < 9; potato++) {
    const place = toView({ x: CAR_X.from + 18 + noise(potato, 1) * 40, y: fromY + 14 + potato * 16 }, 62 + noise(potato, 2) * 12);
    drawShape(ctx, ellipse(place.x, place.y + Math.sin(frame * 0.4 + potato), 13, 10, noise(potato, 3)), "#D9B47A", LINE);
  }
};

const drawPotatoWagon = (ctx: Ctx, fromY: number) => {
  const toY = fromY + 160;
  drawCarBox(ctx, fromY, toY, { bottom: 20, top: 58 }, { front: PALETTE.woodDark, side: PALETTE.wood, top: "rgba(0, 0, 0, 0)" });
  drawWheels(ctx, [fromY + 30, toY - 30]);
};

const drawTankWagon = (ctx: Ctx, fromY: number) => {
  const toY = fromY + 170;
  drawCarBox(ctx, fromY, toY, { bottom: 20, top: 32 }, { front: PALETTE.ink, side: "#5B463A", top: "#5B463A" });
  const start = toView({ x: -270, y: fromY + 24 }, 58);
  const end = toView({ x: -270, y: toY - 24 }, 58);
  const tank = new Path2D();
  tank.moveTo(start.x, start.y);
  tank.lineTo(end.x, end.y);
  strokeShape(ctx, tank, 54);
  strokeShape(ctx, tank, 48, PALETTE.ketchup);
  const dome = toView({ x: -270, y: (fromY + toY) / 2 }, 86);
  drawShape(ctx, ellipse(dome.x, dome.y, 13, 9), PALETTE.steel, LINE);
  drawWheels(ctx, [fromY + 30, toY - 30]);
};

const drawPassengerCar = (ctx: Ctx, fromY: number, toY: number) => {
  drawCarBox(ctx, fromY, toY, { bottom: 20, top: 92 }, { front: "#C99A20", side: PALETTE.page, top: PALETTE.paper });
  for (let y = fromY + 16; y < toY - 30; y += 36) {
    drawShape(ctx, wallAlongY(CAR_X.to, y, y + 24, 52, 78), "#8FAEBB", LINE);
  }
  drawWheels(ctx, [fromY + 30, toY - 30]);
};

const drawCarBox = (
  ctx: Ctx,
  fromY: number,
  toY: number,
  { bottom, top }: { bottom: number; top: number },
  colors: { front: string; side: string; top: string },
) => drawBox(ctx, { fromX: CAR_X.from, toX: CAR_X.to, fromY, toY, bottom, top }, colors);

const drawWheels = (ctx: Ctx, ys: number[]) => {
  ys.forEach((y) => {
    const axle = toView({ x: CAR_X.to, y }, 15);
    drawShape(ctx, ellipse(axle.x, axle.y, 13, 15), PALETTE.ink, LINE);
    drawShape(ctx, ellipse(axle.x, axle.y, 5, 6), PALETTE.steel, 1.5);
  });
};

/** The three visible faces of a block set on the map: front left, right side and top. */
const drawBox = (ctx: Ctx, box: Box, colors: { front: string; side: string; top: string }) => {
  const { fromX, toX, fromY, toY, bottom, top } = box;
  drawShape(ctx, wallAlongX(toY, fromX, toX, bottom, top), colors.front, LINE);
  drawShape(ctx, wallAlongY(toX, fromY, toY, bottom, top), colors.side, LINE);
  drawShape(ctx, flatQuad(fromX, toX, fromY, toY, top), colors.top, LINE);
};
