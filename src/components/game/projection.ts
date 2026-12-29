import { Point } from "../../game";

/** La taille du dessin, en pixels avant la mise à l'échelle de la fenêtre. */
export const VIEW = { width: 1400, height: 780 };

/** Un pixel du dessin pour une unité de la carte, le long de l'axe horizontal. */
export const ISO_SCALE = 0.66;

// Le coin (0, 0) de la carte : le sommet du losange, avec de la place au-dessus pour le décor.
const MAP_TOP = { x: VIEW.width / 2, y: 100 };

/** La hauteur à laquelle volent les tirs : celle du pot de sauce. */
export const SHOT_HEIGHT = 34;

/** Le point du dessin d'un point de la carte, à `height` pixels au-dessus du sol. */
export const toScene = ({ x, y }: Point, height = 0): Point => ({
  x: MAP_TOP.x + (x - y) * ISO_SCALE,
  y: MAP_TOP.y + ((x + y) * ISO_SCALE) / 2 - height,
});

/** Le point de la carte vu en ce point du dessin, à `height` pixels au-dessus du sol. */
export const toMap = ({ x, y }: Point, height = 0): Point => {
  const difference = (x - MAP_TOP.x) / ISO_SCALE;
  const sum = ((y + height - MAP_TOP.y) / ISO_SCALE) * 2;

  return { x: (sum + difference) / 2, y: (sum - difference) / 2 };
};
