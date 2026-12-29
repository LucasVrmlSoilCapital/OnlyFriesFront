import { ENEMIES, Enemy, EnemyKind, GameState, Point } from "../../game";
import { toView, VIEW } from "./projection";

/** La distance entre le centre d'une flèche et le bord de l'écran, en pixels. */
export const ARROW_INSET = 44;
// Plus loin du bord quand la page affiche quelque chose par-dessus le canvas, même sur la plus petite fenêtre.
export const BOSS_BAR_INSET = 120;
export const BOOST_BADGES_INSET = 170;
// La hauteur du corps d'un légume, au-dessus de ses pieds.
const VEGETABLE_BODY_HEIGHT = 30;

export interface Arrow {
  /** La place de la flèche à l'écran. */
  x: number;
  y: number;
  /** La direction de l'ennemi, en radians : zéro vers la droite, puis dans le sens des aiguilles. */
  angle: number;
  kind: EnemyKind;
  isBoss: boolean;
}

/** La distance, en pixels, entre chaque bord de l'écran et les flèches. */
interface Insets {
  top: number;
  bottom: number;
}

/** Une flèche au bord de l'écran pour chaque ennemi hors de vue, celles des boss à la fin pour passer devant. */
export const offScreenArrows = (game: Pick<GameState, "enemies" | "boostTicks">, cameraOrigin: Point): Arrow[] => {
  const insets = insetsOf(game);

  return game.enemies
    .map((enemy) => arrowTo(enemy, cameraOrigin, insets))
    .filter((arrow): arrow is Arrow => arrow !== null)
    .sort((one, other) => Number(one.isBoss) - Number(other.isBoss));
};

// La barre du boss est en bas de l'écran, les badges des sauces en haut.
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

// La flèche est là où la droite du centre de l'écran à l'ennemi croise le cadre intérieur.
const onTheEdge = (target: Point, { top, bottom }: Insets) => {
  const center = { x: VIEW.width / 2, y: VIEW.height / 2 };
  const offset = { x: target.x - center.x, y: target.y - center.y };
  const verticalReach = offset.y < 0 ? center.y - top : center.y - bottom;
  const shrink = Math.min((center.x - ARROW_INSET) / Math.abs(offset.x), verticalReach / Math.abs(offset.y));

  return { x: center.x + offset.x * shrink, y: center.y + offset.y * shrink, angle: Math.atan2(offset.y, offset.x) };
};
