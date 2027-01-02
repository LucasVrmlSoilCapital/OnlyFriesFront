import { ENEMIES, Enemy, EnemyKind, GameState, Point } from "../../game";
import { toView, VIEW } from "./projection";

/** The distance between the center of an arrow and the edge of the screen, in pixels. */
export const ARROW_INSET = 44;
// Further from the edge when the page shows something over the canvas, even on the smallest window.
export const BOSS_BAR_INSET = 120;
export const BOOST_BADGES_INSET = 170;
// The height of a vegetable's body, above its feet.
const VEGETABLE_BODY_HEIGHT = 30;

export interface Arrow {
  /** The arrow's place on the screen. */
  x: number;
  y: number;
  /** The enemy's direction, in radians: zero to the right, then clockwise. */
  angle: number;
  kind: EnemyKind;
  isBoss: boolean;
}

/** The distance, in pixels, between each edge of the screen and the arrows. */
interface Insets {
  top: number;
  bottom: number;
}

/** An arrow at the edge of the screen for each enemy out of view, the bosses' ones last to be on top. */
export const offScreenArrows = (game: Pick<GameState, "enemies" | "boostTicks">, cameraOrigin: Point): Arrow[] => {
  const insets = insetsOf(game);

  return game.enemies
    .map((enemy) => arrowTo(enemy, cameraOrigin, insets))
    .filter((arrow): arrow is Arrow => arrow !== null)
    .sort((one, other) => Number(one.isBoss) - Number(other.isBoss));
};

// The boss bar is at the bottom of the screen, the sauce badges at the top.
const insetsOf = ({ enemies, boostTicks }: Pick<GameState, "enemies" | "boostTicks">): Insets => {
  const hasBoss = enemies.some(({ kind }) => ENEMIES[kind].isBoss);
  const hasBoost = Object.values(boostTicks).some((ticks) => ticks > 0);

  return { top: hasBoost ? BOOST_BADGES_INSET : ARROW_INSET, bottom: hasBoss ? BOSS_BAR_INSET : ARROW_INSET };
};

const arrowTo = ({ kind, position }: Enemy, cameraOrigin: Point, insets: Insets): Arrow | null => {
  const drawn = toView(position, VEGETABLE_BODY_HEIGHT);
  const onScreen = { x: drawn.x - cameraOrigin.x, y: drawn.y - cameraOrigin.y };
  if (onScreen.x >= 0 && onScreen.x <= VIEW.width && onScreen.y >= 0 && onScreen.y <= VIEW.height) {
    return null;
  }

  return { ...onTheEdge(onScreen, insets), kind, isBoss: ENEMIES[kind].isBoss };
};

// The arrow is where the line from the screen center to the enemy crosses the inner frame.
const onTheEdge = (target: Point, { top, bottom }: Insets) => {
  const center = { x: VIEW.width / 2, y: VIEW.height / 2 };
  const offset = { x: target.x - center.x, y: target.y - center.y };
  const verticalReach = offset.y < 0 ? center.y - top : center.y - bottom;
  const shrink = Math.min((center.x - ARROW_INSET) / Math.abs(offset.x), verticalReach / Math.abs(offset.y));

  return { x: center.x + offset.x * shrink, y: center.y + offset.y * shrink, angle: Math.atan2(offset.y, offset.x) };
};
