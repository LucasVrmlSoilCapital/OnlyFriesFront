import colors from "../../../config/colors.json";

export type Ctx = CanvasRenderingContext2D;

export const INK = colors.ink;
export const PALETTE = {
  ...colors,
  fryLight: "#FFDB80",
  cone: "#E8BE86",
  paleWood: "#F8D9B0",
  coneShade: "#C4955A",
  arm: "#F2941C",
  cheek: "#F2866B",
  white: "#FFFFFF",
  tear: "#8FD0F5",
  ketchup: colors.action,
  sprout: "#5E9C3A",
  sproutLight: "#93C45A",
  sproutPale: "#CBE396",
  sproutShade: "#41752A",
  gold: "#FFD23F",
  chicon: "#F7F2D0",
  chiconShade: "#D9DC8C",
  chiconLeaf: "#E9EBA8",
  chiconHeart: "#FBF0A6",
  chiconTip: "#BFD65A",
  mayo: "#FFF1A8",
  mayoShade: "#EBD267",
  tartare: "#EEF4CF",
  samurai: "#FF8A1F",
  flame: "#FFC21A",
  blueFlame: "#2E6BF0",
  blueFlameLight: "#6FC4FF",
  blueFlameCore: "#E8F8FF",
  ketchupLight: "#FF7A5C",
  corn: "#FFD23F",
  cornShade: "#E9A91F",
  carrot: "#F77F1E",
  carrotShade: "#D65F0C",
  leaf: "#5FA843",
  leafLight: "#8CC957",
  broccoli: "#3F8A3C",
  broccoliLight: "#6DB352",
  stem: "#B5D67A",
  tomato: "#EA4B2F",
  tomatoRipe: "#FF6A3D",
  tomatoShade: "#B42A1E",
  seed: "#FFE08A",
  chili: "#CF2015",
  chiliHot: "#FF4A1C",
  onion: "#E0A24C",
  onionShade: "#B9772C",
  onionPurple: "#B65C9C",
  onionPurpleShade: "#8C3F78",
  onionCore: "#F6EFD8",
  mushroom: "#A65A3A",
  mushroomShade: "#7D3F28",
  mushroomStem: "#F3E6CB",
  garlic: "#FBF7EF",
  garlicShade: "#D9CBB5",
  garlicStreak: "#A97FB5",
  spore: "#96A83F",
  sporeShade: "#6F8030",
  sporeLight: "#DCEB7E",
  lettuce: "#7CBF4A",
  meat: "#7A3E1D",
  bun: "#E59B45",
  bunLight: "#F6BD6B",
  cheese: "#FFC72C",
  wood: "#A8693A",
  woodDark: "#7F4A26",
  steel: "#D8DEE0",
  curb: "#A9784F",
  paving: "#F4DFB2",
  ribbonTail: "#A8240F",
};

/** L'ombre au sol : de l'encre très transparente. */
export const SHADOW = "rgba(52, 25, 10, 0.2)";

/** L'épaisseur du contour, dans les unités d'un personnage : la même que sur les dessins de la mascotte. */
export const OUTLINE = 7;

export const fillShape = (ctx: Ctx, path: Path2D, fill: string) => {
  ctx.fillStyle = fill;
  ctx.fill(path);
};

export const strokeShape = (ctx: Ctx, path: Path2D, width = OUTLINE, color: string = INK) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke(path);
};

/** Un aplat de couleur et son contour. */
export const drawShape = (ctx: Ctx, path: Path2D, fill: string, width = OUTLINE) => {
  fillShape(ctx, path, fill);
  strokeShape(ctx, path, width);
};

/** Un bras, une jambe : un trait épais de couleur avec un contour. */
export const drawLimb = (ctx: Ctx, path: Path2D, color: string, thickness: number, outline = OUTLINE) => {
  strokeShape(ctx, path, thickness + 2 * outline);
  strokeShape(ctx, path, thickness, color);
};

/** Plusieurs formes qui se chevauchent et partagent un seul contour. */
export const drawBlob = (ctx: Ctx, paths: Path2D[], fill: string, width = OUTLINE) => {
  paths.forEach((path) => strokeShape(ctx, path, 2 * width));
  paths.forEach((path) => fillShape(ctx, path, fill));
};

export const ellipse = (x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0): Path2D => {
  const path = new Path2D();
  path.ellipse(x, y, radiusX, radiusY, tilt, 0, 2 * Math.PI);

  return path;
};

export const roundedBox = (x: number, y: number, width: number, height: number, radius: number): Path2D => {
  const path = new Path2D();
  path.moveTo(x + radius, y);
  path.arcTo(x + width, y, x + width, y + height, radius);
  path.arcTo(x + width, y + height, x, y + height, radius);
  path.arcTo(x, y + height, x, y, radius);
  path.arcTo(x, y, x + width, y, radius);
  path.closePath();

  return path;
};

export const polygon = (points: { x: number; y: number }[]): Path2D => {
  const path = new Path2D();
  points.forEach(({ x, y }, index) => (index === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
  path.closePath();

  return path;
};

export const star = (x: number, y: number, radius: number, turn = 0): Path2D => {
  const points = Array.from({ length: 10 }, (_, index) => {
    const angle = turn + (index * Math.PI) / 5 - Math.PI / 2;
    const reach = index % 2 === 0 ? radius : radius * 0.45;

    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
  });

  return polygon(points);
};

/** Dessine avec une transformation, puis la retire. */
export const withTransform = (ctx: Ctx, apply: () => void, draw: () => void) => {
  ctx.save();
  apply();
  draw();
  ctx.restore();
};

/** Un nombre entre 0 et 1, toujours le même pour les mêmes entrées : pour les détails qui ne doivent pas scintiller. */
export const noise = (first: number, second = 0): number => {
  const value = Math.sin(first * 127.1 + second * 311.7) * 43758.5453;

  return value - Math.floor(value);
};
