import { MoveDirection, Point, TickInput, UPGRADE_KINDS, UpgradeKind } from "../../game";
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
const SPRINT_KEYS = ["ShiftLeft", "ShiftRight"];
// Allume et éteint le tir automatique sur l'ennemi le plus proche, pour jouer sans souris.
const AUTO_SHOOTING_KEY = "KeyE";

// Les chiffres choisissent les améliorations dans l'ordre où elles sont proposées.
const UPGRADE_KEYS = new Map<string, UpgradeKind>(
  UPGRADE_KINDS.flatMap((kind, index): [string, UpgradeKind][] => [
    [`Digit${index + 1}`, kind],
    [`Numpad${index + 1}`, kind],
  ]),
);

export const GAME_KEYS = [...Object.values(DIRECTION_KEYS).flat(), THROW_KEY, AUTO_SHOOTING_KEY, ...SPRINT_KEYS, ...Array.from(UPGRADE_KEYS.keys())];

export interface Controls {
  pressKey: (code: string) => void;
  releaseKey: (code: string) => void;
  /** Vise un point de l'écran. */
  aimAt: (point: Point) => void;
  pressTrigger: () => void;
  releaseTrigger: () => void;
  pressThrow: () => void;
  releaseThrow: () => void;
  chooseUpgrade: (kind: UpgradeKind) => void;
  releaseAll: () => void;
  /** Vrai tant que le tir automatique est allumé. Un clic l'éteint. */
  isAutoShootingOn: () => boolean;
  /**
   * L'entrée du prochain tick, avec la caméra à `cameraOrigin`. Un clic plus court qu'un tick compte une fois.
   * Le tir automatique vise `nearestEnemy` au lieu du curseur.
   */
  readTickInput: (cameraOrigin: Point, nearestEnemy?: Point | null) => TickInput;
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
  let isAutoShootingOn = false;
  let chosenUpgrade: UpgradeKind | undefined;

  const chooseUpgrade = (kind: UpgradeKind) => {
    chosenUpgrade = kind;
  };

  const pressThrow = () => {
    burgerThrow = { isHeld: true, wasPressed: true };
  };
  const releaseThrow = () => {
    burgerThrow = { ...burgerThrow, isHeld: false };
  };

  return {
    pressKey: (code) => {
      // Une touche tenue se répète : seul le premier appui bascule le tir automatique.
      if (code === AUTO_SHOOTING_KEY && !heldKeys.has(code)) {
        isAutoShootingOn = !isAutoShootingOn;
      }
      heldKeys.add(code);
      if (code === THROW_KEY) {
        pressThrow();
      }
      const upgrade = UPGRADE_KEYS.get(code);
      if (upgrade) {
        chooseUpgrade(upgrade);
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
    releaseThrow,
    chooseUpgrade,
    releaseAll: () => {
      heldKeys.clear();
      chosenUpgrade = undefined;
      trigger = RELEASED;
      burgerThrow = RELEASED;
    },
    isAutoShootingOn: () => isAutoShootingOn,
    readTickInput: (cameraOrigin, nearestEnemy = null) => {
      const isShooting = trigger.isHeld || trigger.wasPressed;
      const isThrowing = burgerThrow.isHeld || burgerThrow.wasPressed;
      trigger = { ...trigger, wasPressed: false };
      burgerThrow = { ...burgerThrow, wasPressed: false };

      const choice = chosenUpgrade && { chosenUpgrade };
      chosenUpgrade = undefined;

      const move = moveOf(heldKeys);
      const isSprintKeyHeld = SPRINT_KEYS.some((code) => heldKeys.has(code));
      if (isAutoShootingOn) {
        return { move, shootAt: nearestEnemy, isAutoShot: true, throwAt: isThrowing ? nearestEnemy : null, isSprintKeyHeld, ...choice };
      }

      const aimedPoint = drawingPointAt(cursor, cameraOrigin);

      return {
        move,
        shootAt: isShooting ? toMap(aimedPoint, SHOT_HEIGHT) : null,
        isAutoShot: false,
        throwAt: isThrowing ? toMap(aimedPoint) : null,
        isSprintKeyHeld,
        ...choice,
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
