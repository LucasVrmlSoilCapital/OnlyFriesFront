import { ENEMIES } from "./config";
import { Circle, circlesTouch, moveWithinMap, pointBetween } from "./geometry";
import { Enemy, Jump, JumpPower, Point } from "./state";

/** A vegetable's jump on the next tick: rest, crouch, flight and landing follow each other. */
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
      // A jump that is ready waits for its turn.
      if (!mayStart) {
        return jump;
      }

      // Where the vegetable fits, clear of the props.
      const target = moveWithinMap({ position: player, radius }, { x: 0, y: 0 });
      return { phase: "crouching", ticksLeft: power.crouchTicks, target };
    case "crouching":
      return { phase: "airborne", ticksLeft: power.airTicks, from: position, target: jump.target };
    case "airborne":
      return { phase: "landing", target: jump.target };
  }
};

/** The position the jump gives the vegetable, `null` when it is free to walk. */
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

/** The share of the flight already done, from 0 to 1. */
export const flownShare = ({ ticksLeft }: { ticksLeft: number }, { airTicks }: JumpPower): number => 1 - ticksLeft / airTicks;

/** In the air, a vegetable is hit by nothing and touches nobody. */
export const isAirborne = ({ jump }: Enemy): boolean => jump?.phase === "airborne";

/** The damage of each landing that reaches this circle during this tick. */
export const blastDamagesOn = (enemies: Enemy[], area: Circle): number[] =>
  enemies.flatMap(({ kind, jump }) => {
    const { power } = ENEMIES[kind];
    if (power?.type !== "jump" || jump?.phase !== "landing") {
      return [];
    }

    return circlesTouch({ position: jump.target, radius: power.blastRadius }, area) ? [power.blastDamage] : [];
  });
