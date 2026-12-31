import { MAP } from "./config";
import { Point } from "./state";

export interface Circle {
  position: Point;
  radius: number;
}

// Racine carrée seulement : sinus, cosinus et `Math.hypot` peuvent varier d'un moteur JavaScript à l'autre.
export const distanceBetween = (from: Point, to: Point): number => {
  const x = to.x - from.x;
  const y = to.y - from.y;

  return Math.sqrt(x * x + y * y);
};

/** Renvoie un vecteur nul quand les deux points sont confondus. */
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

/** Le point à la part `share`, de 0 à 1, du trajet droit de `from` à `to`. */
export const pointBetween = (from: Point, to: Point, share: number): Point => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
});

/**
 * La direction `aim`, donnée dans le repère d'un cap : `x` le long du cap et `y` à sa droite. Sans angle : sinus et cosinus
 * peuvent varier d'un moteur à l'autre.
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

/** Déplace un rond qui reste dans la carte et glisse le long des décors. */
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
