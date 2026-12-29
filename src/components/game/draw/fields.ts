// Autour de la place, sur ses deux bords de devant : des champs de pommes de terre sur leurs buttes, séparés par
// une bande de couvert végétal.
import { MAP, Point } from "../../../game";
import { toView } from "../projection";
import { flatQuad } from "./walls";
import { Ctx, drawShape, ellipse, fillShape, noise, PALETTE, polygon, strokeShape } from "./pen";

const LINE = 2;
// Le trottoir et ses caisses restent entre la place et les champs.
const DISTANCE_FROM_SQUARE = 240;
const FIELD_DEPTH = 660;
const RIDGE = { spacing: 104, halfWidth: 34, height: 18 };
const PLANT_SPACING = 58;
const SOIL = { ground: "#8A5A36", side: "#6E4428", top: "#A26D42" };
const COVER_FLOWERS = ["#8E6BC4", PALETTE.gold, PALETTE.paper];

/** Une parcelle le long d'un bord : de `startAlong` à `endAlong` le long du bord. */
interface Plot {
  side: "left" | "right";
  startAlong: number;
  endAlong: number;
}

const FIELDS: Plot[] = [
  { side: "left", startAlong: 40, endAlong: 790 },
  { side: "left", startAlong: 1130, endAlong: 1970 },
  { side: "right", startAlong: -120, endAlong: 800 },
  { side: "right", startAlong: 1100, endAlong: 1940 },
];

const COVER_STRIPS: Plot[] = [
  { side: "left", startAlong: 820, endAlong: 1100 },
  { side: "right", startAlong: 830, endAlong: 1070 },
];

export const drawFields = (ctx: Ctx) => {
  FIELDS.forEach((field) => drawPotatoField(ctx, field));
  COVER_STRIPS.forEach((strip) => drawCoverStrip(ctx, strip));
};

const drawPotatoField = (ctx: Ctx, field: Plot) => {
  drawShape(ctx, groundOf(field), SOIL.ground, LINE);

  // Les buttes partent de la place, de la plus au fond à la plus devant.
  for (let along = field.startAlong + RIDGE.spacing / 2; along < field.endAlong; along += RIDGE.spacing) {
    drawRidge(ctx, field, along);
    drawPlants(ctx, field, along);
  }
};

const groundOf = (plot: Plot) => {
  const nearCorner = mapPointOf(plot, plot.startAlong, 0);
  const farCorner = mapPointOf(plot, plot.endAlong, FIELD_DEPTH);

  return flatQuad(nearCorner.x, farCorner.x, nearCorner.y, farCorner.y);
};

const drawRidge = (ctx: Ctx, field: Plot, along: number) => {
  const corner = (offset: number, away: number, height = 0) => toView(mapPointOf(field, along + offset, away), height);
  const start = 24;
  const end = FIELD_DEPTH - 24;
  const { halfWidth, height } = RIDGE;
  const crest = halfWidth / 3;

  const flank = polygon([corner(halfWidth, start), corner(halfWidth, end), corner(crest, end, height), corner(crest, start, height)]);
  const back = polygon([corner(-halfWidth, start), corner(-halfWidth, end), corner(-crest, end, height), corner(-crest, start, height)]);
  const top = polygon([corner(-crest, start, height), corner(crest, start, height), corner(crest, end, height), corner(-crest, end, height)]);
  const cap = polygon([corner(-halfWidth, end), corner(-crest, end, height), corner(crest, end, height), corner(halfWidth, end)]);

  drawShape(ctx, back, SOIL.top, LINE);
  drawShape(ctx, flank, SOIL.side, LINE);
  drawShape(ctx, top, SOIL.top, LINE);
  drawShape(ctx, cap, SOIL.side, LINE);
};

// Le point de la carte à `along` le long du bord et à `away` de la place. Le bord de gauche à l'écran suit
// l'axe x, celui de droite l'axe y.
const mapPointOf = ({ side }: Plot, along: number, away: number): Point => {
  const outward = (side === "left" ? MAP.height : MAP.width) + DISTANCE_FROM_SQUARE + away;

  return side === "left" ? { x: along, y: outward } : { x: outward, y: along };
};

// Des touffes de fanes sur la crête, avec quelques fleurs.
const drawPlants = (ctx: Ctx, field: Plot, along: number) => {
  for (let away = 60; away < FIELD_DEPTH - 40; away += PLANT_SPACING) {
    const jitter = noise(along, away);
    const plantPoint = toView(mapPointOf(field, along, away + jitter * 12), RIDGE.height);

    const size = 0.8 + jitter * 0.4;

    drawPotatoTuft(ctx, plantPoint, size);
    if (noise(away, along) > 0.7) {
      drawPotatoFlower(ctx, plantPoint.x + 2, plantPoint.y - 17 * size);
    }
  }
};

const drawPotatoTuft = (ctx: Ctx, { x, y }: Point, size: number) => {
  [
    [-9, -3, -0.5],
    [9, -4, 0.5],
    [0, -11, 0],
  ].forEach(([dx, dy, tilt], index) => {
    const leaf = ellipse(x + dx * size, y + dy * size, 9 * size, 7 * size, tilt);
    drawShape(ctx, leaf, index === 2 ? PALETTE.leafLight : PALETTE.leaf, LINE);
  });
};

const drawPotatoFlower = (ctx: Ctx, x: number, y: number) => {
  drawShape(ctx, ellipse(x, y, 3.5), PALETTE.paper, 1.5);
  fillShape(ctx, ellipse(x, y, 1.5), PALETTE.gold);
};

// Un couvert en fleurs : de la verdure qui couvre le sol entre deux champs de pommes de terre.
const drawCoverStrip = (ctx: Ctx, strip: Plot) => {
  drawShape(ctx, groundOf(strip), PALETTE.sprout, LINE);

  const tufts = Array.from({ length: 150 }, (_, index) => tuftPointOf(strip, index)).sort((one, other) => one.y - other.y);

  tufts.forEach(({ x, y }, index) => {
    const height = 12 + noise(index, 7) * 12;
    strokeShape(ctx, new Path2D(`M${x - 6} ${y}l3 ${-height * 0.7}M${x} ${y}v${-height}M${x + 6} ${y}l-2 ${-height * 0.8}`), 3, PALETTE.sproutLight);
    if (index % 3 === 0) {
      drawShape(ctx, ellipse(x, y - height, 4.5), COVER_FLOWERS[(index / 3) % COVER_FLOWERS.length], 1.5);
    }
  });
};

// Un point au hasard de la bande, à l'écart de ses bords.
const tuftPointOf = (strip: Plot, index: number): Point => {
  const width = strip.endAlong - strip.startAlong;
  const along = strip.startAlong + 16 + noise(index, width) * (width - 32);
  const away = 16 + noise(width, index) * (FIELD_DEPTH - 32);

  return toView(mapPointOf(strip, along, away));
};
