import { MAP } from "./config";
import { Point } from "./state";

export interface Circle {
  position: Point;
  radius: number;
}

// Square root only: sine, cosine and `Math.hypot` can differ from one JavaScript engine to another.
export const distanceBetween = (from: Point, to: Point): number => {
  const x = to.x - from.x;
  const y = to.y - from.y;

  return Math.sqrt(x * x + y * y);
};

/** Returns a zero vector when the two points are the same. */
export const vectorTowards = (from: Point, to: Point, length: number): Point => {
  const distance = distanceBetween(from, to);
  if (distance === 0) {
    return { x: 0, y: 0 };
  }

  return { x: ((to.x - from.x) / distance) * length, y: ((to.y - from.y) / distance) * length };
};

export const addPoints = (point: Point, offset: Point): Point => ({
  x: point.x + offset.x,
  y: point.y + offset.y,
});

/** The point at share `share`, from 0 to 1, of the straight path from `from` to `to`. */
export const pointBetween = (from: Point, to: Point, share: number): Point => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
});

/**
 * The direction `aim`, given in the frame of a heading: `x` along the heading and `y` to its right. With no angle: sine
 * and cosine can differ from one engine to another.
 */
export const turnedTowards = (heading: Point, { x, y }: Point): Point => ({
  x: heading.x * x - heading.y * y,
  y: heading.y * x + heading.x * y,
});

export const circlesTouch = (circle: Circle, other: Circle): boolean =>
  distanceBetween(circle.position, other.position) <= circle.radius + other.radius;

export const keepInsideMap = (position: Point, radius: number): Point => ({
  x: Math.min(Math.max(position.x, radius), MAP.width - radius),
  y: Math.min(Math.max(position.y, radius), MAP.height - radius),
});

export const isOutsideMap = ({ x, y }: Point): boolean =>
  x < 0 || y < 0 || x > MAP.width || y > MAP.height;

export const touchesProp = (circle: Circle): boolean =>
  MAP.props.some((prop) => circlesTouch(circle, prop));

/** Moves a circle that stays inside the map and slides along the props. */
export const moveWithinMap = ({ position, radius }: Circle, offset: Point): Point => {
  let moved = keepInsideMap(addPoints(position, offset), radius);

  for (const prop of MAP.props) {
    moved = pushOutOf(prop, { position: moved, radius });
  }

  return moved;
};

const pushOutOf = (obstacle: Circle, { position, radius }: Circle): Point => {
  const minimumDistance = obstacle.radius + radius;
  if (distanceBetween(obstacle.position, position) >= minimumDistance) {
    return position;
  }

  return addPoints(obstacle.position, vectorTowards(obstacle.position, position, minimumDistance));
};
