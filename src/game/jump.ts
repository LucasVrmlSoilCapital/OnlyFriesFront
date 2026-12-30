import { ENEMIES } from "./config";
import { Circle, circlesTouch, moveWithinMap, pointBetween } from "./geometry";
import { Enemy, Jump, JumpPower, Point } from "./state";

/** Le saut d'un légume au tick suivant : repos, accroupissement, vol et retombée se suivent. */
export const nextJump = (
  { kind, position, jump }: Enemy,
  player: Point,
  { mayStart }: { mayStart: boolean },
): Jump | null => {
  const { power, radius } = ENEMIES[kind];
  if (power?.type !== "jump" || jump === null) {
    return null;
  }
  if (jump.phase === "landing") {
    return { phase: "resting", ticksLeft: power.restTicks };
  }
  if (jump.ticksLeft > 1) {
    return { ...jump, ticksLeft: jump.ticksLeft - 1 };
  }

  switch (jump.phase) {
    case "resting":
      // Le saut prêt attend son tour.
      if (!mayStart) {
        return jump;
      }

      // Là où le légume tient, hors des décors.
      const target = moveWithinMap({ position: player, radius }, { x: 0, y: 0 });
      return { phase: "crouching", ticksLeft: power.crouchTicks, target };
    case "crouching":
      return { phase: "airborne", ticksLeft: power.airTicks, from: position, target: jump.target };
    case "airborne":
      return { phase: "landing", target: jump.target };
  }
};

/** La place que le saut donne au légume, `null` quand il est libre de marcher. */
export const jumpPositionOf = ({ kind, position }: Enemy, jump: Jump | null): Point | null => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "jump" || jump === null || jump.phase === "resting") {
    return null;
  }
  if (jump.phase === "crouching") {
    return position;
  }
  if (jump.phase === "landing") {
    return jump.target;
  }

  return pointBetween(jump.from, jump.target, flownShare(jump, power));
};

/** La part du vol déjà faite, de 0 à 1. */
export const flownShare = ({ ticksLeft }: { ticksLeft: number }, { airTicks }: JumpPower): number => 1 - ticksLeft / airTicks;

/** En l'air, un légume n'est touché par rien et ne touche personne. */
export const isAirborne = ({ jump }: Enemy): boolean => jump?.phase === "airborne";

/** Les dégâts de chaque retombée qui atteint ce rond pendant ce tick. */
export const blastDamagesOn = (enemies: Enemy[], area: Circle): number[] =>
  enemies.flatMap(({ kind, jump }) => {
    const { power } = ENEMIES[kind];
    if (power?.type !== "jump" || jump?.phase !== "landing") {
      return [];
    }

    return circlesTouch({ position: jump.target, radius: power.blastRadius }, area) ? [power.blastDamage] : [];
  });
