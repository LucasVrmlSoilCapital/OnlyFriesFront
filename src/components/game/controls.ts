import { MoveDirection, Point, TickInput, UpgradeKind, UPGRADES } from "../../game";
import { drawingPointAt } from "./camera";
import { SHOT_HEIGHT, toMap, VIEW } from "./projection";

// Une touche du jeu est soit la lettre tapée, soit le code, qui désigne la place de la touche.
// Z, Q, S et D déplacent la mascotte. W et A aussi, pour jouer avec WASD sur un clavier QWERTY.
/* eslint-disable local/no-untranslated-text -- names of keys, as the browser gives them */
const DIRECTION_KEYS = {
  up: ["ArrowUp", "z", "w"],
  down: ["ArrowDown", "s"],
  left: ["ArrowLeft", "q", "a"],
  right: ["ArrowRight", "d"],
};
const THROW_KEY = "Space";
const RELOAD_KEY = "r";
const SPRINT_KEYS = ["ShiftLeft", "ShiftRight"];
// Allume et éteint le tir automatique, pour jouer sans souris.
const AUTO_SHOOTING_KEY = "e";

// Les chiffres prennent les cartes de l'offre dans l'ordre où elles sont montrées.
const CARD_KEYS = new Map<string, number>(
  Array.from({ length: UPGRADES.cardsPerOffer }, (_, cardIndex): [string, number][] => [
    [`Digit${cardIndex + 1}`, cardIndex],
    [`Numpad${cardIndex + 1}`, cardIndex],
  ]).flat(),
);
/* eslint-enable local/no-untranslated-text */

const GAME_KEYS = [...Object.values(DIRECTION_KEYS).flat(), THROW_KEY, AUTO_SHOOTING_KEY, RELOAD_KEY, ...SPRINT_KEYS, ...Array.from(CARD_KEYS.keys())];

/** La touche du jeu qu'un événement du clavier désigne, s'il en désigne une. Une majuscule vaut sa minuscule. */
export const gameKeyOf = ({ key, code }: Pick<KeyboardEvent, "key" | "code">): string | undefined =>
  [key.toLowerCase(), code].find((gameKey) => GAME_KEYS.includes(gameKey));

/**
 * Ce que visent les tirs et le burger quand le tir automatique est allumé. `shootAt` : le légume le plus proche à portée
 * de la mascotte. `throwAt` : le légume le plus proche, même hors de portée. `null` sans légume à viser.
 */
export interface AutoAim {
  shootAt: Point | null;
  throwAt: Point | null;
}

const NO_AUTO_AIM: AutoAim = { shootAt: null, throwAt: null };

export interface Controls {
  pressKey: (gameKey: string) => void;
  releaseKey: (gameKey: string) => void;
  /** Vise un point de l'écran. */
  aimAt: (point: Point) => void;
  pressTrigger: () => void;
  releaseTrigger: () => void;
  pressThrow: () => void;
  chooseUpgrade: (kind: UpgradeKind) => void;
  releaseAll: () => void;
  /** Vrai tant que le tir automatique est allumé. Un clic l'éteint. */
  isAutoShootingOn: () => boolean;
  /**
   * L'entrée du prochain tick, avec la caméra à `cameraOrigin`. Un clic plus court qu'un tick compte une fois.
   * Un appui ne lance qu'un burger, même tenu. La touche du rechargement aussi ne compte qu'à l'appui.
   * Le tir automatique vise `autoAim` au lieu du curseur. Un chiffre prend la carte à cette place dans `offer`.
   */
  readTickInput: (cameraOrigin: Point, autoAim?: AutoAim, offer?: UpgradeKind[]) => TickInput;
  cursor: () => Point;
}

interface Button {
  isHeld: boolean;
  wasPressed: boolean;
}

const RELEASED: Button = { isHeld: false, wasPressed: false };

export const createControls = (): Controls => {
  const heldKeys = new Set<string>();
  // Avant que la souris bouge, le pot vise à droite de la mascotte.
  let cursor = { x: VIEW.width, y: VIEW.height / 2 };
  let trigger = RELEASED;
  let wasThrowPressed = false;
  let wasReloadPressed = false;
  let isAutoShootingOn = false;
  let clickedUpgrade: UpgradeKind | undefined;
  let pressedCardIndex: number | undefined;

  const chooseUpgrade = (kind: UpgradeKind) => {
    clickedUpgrade = kind;
  };

  const pressThrow = () => {
    wasThrowPressed = true;
  };

  return {
    pressKey: (gameKey) => {
      // Une touche tenue se répète : seul le premier appui bascule le tir automatique, lance un burger ou recharge.
      const isFirstPress = !heldKeys.has(gameKey);
      heldKeys.add(gameKey);
      if (gameKey === AUTO_SHOOTING_KEY && isFirstPress) {
        isAutoShootingOn = !isAutoShootingOn;
      }
      if (gameKey === THROW_KEY && isFirstPress) {
        pressThrow();
      }
      if (gameKey === RELOAD_KEY && isFirstPress) {
        wasReloadPressed = true;
      }
      const cardIndex = CARD_KEYS.get(gameKey);
      if (cardIndex !== undefined) {
        pressedCardIndex = cardIndex;
      }
    },
    releaseKey: (gameKey) => {
      heldKeys.delete(gameKey);
    },
    aimAt: (point) => {
      cursor = point;
    },
    pressTrigger: () => {
      isAutoShootingOn = false;
      trigger = { isHeld: true, wasPressed: true };
    },
    releaseTrigger: () => {
      trigger = { ...trigger, isHeld: false };
    },
    pressThrow: () => {
      isAutoShootingOn = false;
      pressThrow();
    },
    chooseUpgrade,
    releaseAll: () => {
      heldKeys.clear();
      clickedUpgrade = undefined;
      pressedCardIndex = undefined;
      trigger = RELEASED;
      wasThrowPressed = false;
      wasReloadPressed = false;
    },
    isAutoShootingOn: () => isAutoShootingOn,
    readTickInput: (cameraOrigin, autoAim = NO_AUTO_AIM, offer = []) => {
      const isShooting = trigger.isHeld || trigger.wasPressed;
      const isThrowing = wasThrowPressed;
      trigger = { ...trigger, wasPressed: false };
      wasThrowPressed = false;
      const isReloadKeyPressed = wasReloadPressed;
      wasReloadPressed = false;

      const pressedUpgrade = pressedCardIndex === undefined ? undefined : offer[pressedCardIndex];
      const chosenUpgrade = clickedUpgrade ?? pressedUpgrade;
      const choice = chosenUpgrade && { chosenUpgrade };
      clickedUpgrade = undefined;
      pressedCardIndex = undefined;

      const move = moveOf(heldKeys);
      const isSprintKeyHeld = SPRINT_KEYS.some((gameKey) => heldKeys.has(gameKey));
      if (isAutoShootingOn) {
        const throwAt = isThrowing ? autoAim.throwAt : null;

        return { move, shootAt: autoAim.shootAt, isAutoShot: true, throwAt, isReloadKeyPressed, isSprintKeyHeld, ...choice };
      }

      const aimedPoint = drawingPointAt(cursor, cameraOrigin);

      return {
        move,
        shootAt: isShooting ? toMap(aimedPoint, SHOT_HEIGHT) : null,
        isAutoShot: false,
        throwAt: isThrowing ? toMap(aimedPoint) : null,
        isReloadKeyPressed,
        isSprintKeyHeld,
        ...choice,
      };
    },
    cursor: () => cursor,
  };
};

// La carte est vue de biais : le haut de l'écran est la direction (-1, -1), la droite (1, -1).
const moveOf = (heldKeys: Set<string>): MoveDirection => {
  const oneIfHeld = (gameKeys: string[]) => (gameKeys.some((gameKey) => heldKeys.has(gameKey)) ? 1 : 0);
  const rightward = oneIfHeld(DIRECTION_KEYS.right) - oneIfHeld(DIRECTION_KEYS.left);
  const downward = oneIfHeld(DIRECTION_KEYS.down) - oneIfHeld(DIRECTION_KEYS.up);

  return {
    x: Math.sign(downward + rightward) as MoveDirection["x"],
    y: Math.sign(downward - rightward) as MoveDirection["y"],
  };
};
