import { MAP, Point, sightCenter } from "../../game";
import { toView, VIEW } from "./projection";

/** The share of the way to the mascot that the camera covers at each tick. */
const FOLLOW_RATE = 0.1;
// The screen center aims at the mascot's body, above its feet.
const MASCOT_BODY_HEIGHT = 40;

/** The most a shake shifts the image, in pixels. */
export const SHAKE_REACH = 9;

/** The point of the map drawing under a point of the screen. */
export const drawingPointAt = (screenPoint: Point, origin: Point): Point => ({
  x: screenPoint.x + origin.x,
  y: screenPoint.y + origin.y,
});

/** The camera is the map point at the center of the screen. */
export const followMascot = (camera: Point, mascot: Point): Point => {
  const target = sightCenter(mascot);

  return { x: camera.x + (target.x - camera.x) * FOLLOW_RATE, y: camera.y + (target.y - camera.y) * FOLLOW_RATE };
};

/** The point of the map drawing that falls at the top left of the screen, to the pixel. */
export const cameraOrigin = (camera: Point): Point => {
  const center = toView(camera, MASCOT_BODY_HEIGHT);

  return { x: Math.round(center.x - VIEW.width / 2), y: Math.round(center.y - VIEW.height / 2) };
};

// The part of the map drawing the camera can show: its four extreme positions, and the shakes.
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
