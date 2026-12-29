import { MoveDirection, Point, TickInput } from "../../game";
import { drawingPointAt } from "./camera";
import { SHOT_HEIGHT, toMap, VIEW } from "./projection";

// Les codes désignent la place de la touche : KeyW, KeyA, KeyS et KeyD sont Z, Q, S et D sur un clavier français.
const DIRECTION_KEYS = {
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
};
const THROW_KEY = "Space";

export const GAME_KEYS = [...Object.values(DIRECTION_KEYS).flat(), THROW_KEY];

export interface Controls {
  pressKey: (code: string) => void;
  releaseKey: (code: string) => void;
  /** Vise un point de l'écran. */
  aimAt: (point: Point) => void;
  pressTrigger: () => void;
  releaseTrigger: () => void;
  pressThrow: () => void;
  releaseThrow: () => void;
  releaseAll: () => void;
  /** L'entrée du prochain tick, avec la caméra à `cameraOrigin`. Un clic plus court qu'un tick compte une fois. */
  readTickInput: (cameraOrigin: Point) => TickInput;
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
  let burgerThrow = RELEASED;

  const pressThrow = () => {
    burgerThrow = { isHeld: true, wasPressed: true };
  };
  const releaseThrow = () => {
    burgerThrow = { ...burgerThrow, isHeld: false };
  };

  return {
    pressKey: (code) => {
      heldKeys.add(code);
      if (code === THROW_KEY) {
        pressThrow();
      }
    },
    releaseKey: (code) => {
      heldKeys.delete(code);
      if (code === THROW_KEY) {
        releaseThrow();
      }
    },
    aimAt: (point) => {
      cursor = point;
    },
    pressTrigger: () => {
      trigger = { isHeld: true, wasPressed: true };
    },
    releaseTrigger: () => {
      trigger = { ...trigger, isHeld: false };
    },
    pressThrow,
    releaseThrow,
    releaseAll: () => {
      heldKeys.clear();
      trigger = RELEASED;
      burgerThrow = RELEASED;
    },
    readTickInput: (cameraOrigin) => {
      const isShooting = trigger.isHeld || trigger.wasPressed;
      const isThrowing = burgerThrow.isHeld || burgerThrow.wasPressed;
      trigger = { ...trigger, wasPressed: false };
      burgerThrow = { ...burgerThrow, wasPressed: false };

      const aimedPoint = drawingPointAt(cursor, cameraOrigin);

      return {
        move: moveOf(heldKeys),
        shootAt: isShooting ? toMap(aimedPoint, SHOT_HEIGHT) : null,
        throwAt: isThrowing ? toMap(aimedPoint) : null,
      };
    },
    cursor: () => cursor,
  };
};

// La carte est vue de biais : le haut de l'écran est la direction (-1, -1), la droite (1, -1).
const moveOf = (heldKeys: Set<string>): MoveDirection => {
  const oneIfHeld = (codes: string[]) => (codes.some((code) => heldKeys.has(code)) ? 1 : 0);
  const rightward = oneIfHeld(DIRECTION_KEYS.right) - oneIfHeld(DIRECTION_KEYS.left);
  const downward = oneIfHeld(DIRECTION_KEYS.down) - oneIfHeld(DIRECTION_KEYS.up);

  return {
    x: Math.sign(downward + rightward) as MoveDirection["x"],
    y: Math.sign(downward - rightward) as MoveDirection["y"],
  };
};
