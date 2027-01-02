import { MoveDirection, Point, TickInput, UpgradeKind, UPGRADES } from "../../game";
import { drawingPointAt } from "./camera";
import { SHOT_HEIGHT, toMap, VIEW } from "./projection";

// A game key is either the typed letter, or the code, which names the place of the key.
// Z, Q, S and D move the mascot. W and A too, to play with WASD on a QWERTY keyboard.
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
// Turns auto shooting on and off, to play without a mouse.
const AUTO_SHOOTING_KEY = "e";

// The digits take the cards of the offer in the order they are shown.
const CARD_KEYS = new Map<string, number>(
  Array.from({ length: UPGRADES.cardsPerOffer }, (_, cardIndex): [string, number][] => [
    [`Digit${cardIndex + 1}`, cardIndex],
    [`Numpad${cardIndex + 1}`, cardIndex],
  ]).flat(),
);
/* eslint-enable local/no-untranslated-text */

const GAME_KEYS = [...Object.values(DIRECTION_KEYS).flat(), THROW_KEY, AUTO_SHOOTING_KEY, RELOAD_KEY, ...SPRINT_KEYS, ...Array.from(CARD_KEYS.keys())];

/** The game key a keyboard event names, if it names one. An uppercase letter counts as its lowercase. */
export const gameKeyOf = ({ key, code }: Pick<KeyboardEvent, "key" | "code">): string | undefined =>
  [key.toLowerCase(), code].find((gameKey) => GAME_KEYS.includes(gameKey));

/**
 * What the shots and the burger aim at when auto shooting is on. `shootAt`: the nearest vegetable within the
 * mascot's range. `throwAt`: the nearest vegetable, even out of range. `null` with no vegetable to aim at.
 */
export interface AutoAim {
  shootAt: Point | null;
  throwAt: Point | null;
}

const NO_AUTO_AIM: AutoAim = { shootAt: null, throwAt: null };

export interface Controls {
  pressKey: (gameKey: string) => void;
  releaseKey: (gameKey: string) => void;
  /** Aims at a screen point. */
  aimAt: (point: Point) => void;
  pressTrigger: () => void;
  releaseTrigger: () => void;
  pressThrow: () => void;
  chooseUpgrade: (kind: UpgradeKind) => void;
  releaseAll: () => void;
  /** True while auto shooting is on. A click turns it off. */
  isAutoShootingOn: () => boolean;
  /**
   * The input of the next tick, with the camera at `cameraOrigin`. A click shorter than a tick counts once.
   * A press throws only one burger, even when held. The reload key also only counts on press.
   * Auto shooting aims at `autoAim` instead of the cursor. A digit takes the card at that place in `offer`.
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
  // Before the mouse moves, the pot aims to the right of the mascot.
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
      // A held key repeats: only the first press toggles auto shooting, throws a burger or reloads.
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

// The map is seen at an angle: the top of the screen is the direction (-1, -1), the right (1, -1).
const moveOf = (heldKeys: Set<string>): MoveDirection => {
  const oneIfHeld = (gameKeys: string[]) => (gameKeys.some((gameKey) => heldKeys.has(gameKey)) ? 1 : 0);
  const rightward = oneIfHeld(DIRECTION_KEYS.right) - oneIfHeld(DIRECTION_KEYS.left);
  const downward = oneIfHeld(DIRECTION_KEYS.down) - oneIfHeld(DIRECTION_KEYS.up);

  return {
    x: Math.sign(downward + rightward) as MoveDirection["x"],
    y: Math.sign(downward - rightward) as MoveDirection["y"],
  };
};
