import { Point } from "../../game";

/** La taille du dessin, en pixels avant la mise à l'échelle de la fenêtre. */
export const VIEW = { width: 1400, height: 815 };

/** Un pixel du dessin pour une unité de la carte, le long de l'axe horizontal. */
export const ISO_SCALE = 0.66;

/** La hauteur à laquelle volent les tirs : celle du pot de sauce. */
export const SHOT_HEIGHT = 34;

// Le dessin de la carte a son origine au coin (0, 0) : le sommet du losange. La caméra dit quelle part du dessin est à l'écran.

/** Le point du dessin d'un point de la carte, à `height` pixels au-dessus du sol. */
export const toView = ({ x, y }: Point, height = 0): Point => ({
  x: (x - y) * ISO_SCALE,
  y: ((x + y) * ISO_SCALE) / 2 - height,
});

/** Le point de la carte vu en ce point du dessin, à `height` pixels au-dessus du sol. */
export const toMap = ({ x, y }: Point, height = 0): Point => {
  const difference = x / ISO_SCALE;
  const sum = ((y + height) / ISO_SCALE) * 2;

  return { x: (sum + difference) / 2, y: (sum - difference) / 2 };
};
