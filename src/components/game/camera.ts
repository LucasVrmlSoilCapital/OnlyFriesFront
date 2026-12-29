import { MAP, Point, sightCenter } from "../../game";
import { toView, VIEW } from "./projection";

/** La part du chemin vers la mascotte que la caméra fait à chaque tick. */
const FOLLOW_RATE = 0.1;
// Le centre de l'écran vise le corps de la mascotte, au-dessus de ses pieds.
const MASCOT_BODY_HEIGHT = 40;

/** De combien, au plus, une secousse décale l'image, en pixels. */
export const SHAKE_REACH = 9;

/** Le point du dessin de la carte qui se trouve sous un point de l'écran. */
export const drawingPointAt = (screenPoint: Point, origin: Point): Point => ({
  x: screenPoint.x + origin.x,
  y: screenPoint.y + origin.y,
});

/** La caméra est le point de la carte au centre de l'écran. */
export const followMascot = (camera: Point, mascot: Point): Point => {
  const target = sightCenter(mascot);

  return { x: camera.x + (target.x - camera.x) * FOLLOW_RATE, y: camera.y + (target.y - camera.y) * FOLLOW_RATE };
};

/** Le point du dessin de la carte qui tombe en haut à gauche de l'écran, au pixel près. */
export const cameraOrigin = (camera: Point): Point => {
  const center = toView(camera, MASCOT_BODY_HEIGHT);

  return { x: Math.round(center.x - VIEW.width / 2), y: Math.round(center.y - VIEW.height / 2) };
};

// La part du dessin de la carte que la caméra peut montrer : ses quatre positions extrêmes, et les secousses.
const areaCameraCanShow = () => {
  const origins = mapCorners().map((corner) => cameraOrigin(sightCenter(corner)));
  const xs = origins.map((origin) => origin.x);
  const ys = origins.map((origin) => origin.y);
  const left = Math.min(...xs) - SHAKE_REACH;
  const top = Math.min(...ys) - SHAKE_REACH;

  return {
    x: left,
    y: top,
    width: Math.max(...xs) + VIEW.width + SHAKE_REACH - left,
    height: Math.max(...ys) + VIEW.height + SHAKE_REACH - top,
  };
};

const mapCorners = (): Point[] => [
  { x: 0, y: 0 },
  { x: MAP.width, y: 0 },
  { x: 0, y: MAP.height },
  { x: MAP.width, y: MAP.height },
];

export const BACKDROP_AREA = areaCameraCanShow();
