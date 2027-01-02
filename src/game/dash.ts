import { ENEMIES } from "./config";
import { distanceBetween, vectorTowards } from "./geometry";
import { Dash, DashPower, Enemy, Point } from "./state";

/**
 * A vegetable's dash on the next tick: the vegetable starts the dash when it is in range and not in a salvo, then
 * wind-up, dash and rest follow each other.
 */
export const nextDash = (
  { kind, position, dash, volleysLeft }: Enemy,
  target: Point,
  { mayStart }: { mayStart: boolean },
): Dash | null => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "dash") {
    return null;
  }
  if (dash !== null) {
    return advancedDash(dash, power);
  }
  // In the middle of a salvo, the vegetable finishes it before its wind-up.
  if (!mayStart || volleysLeft > 0 || distanceBetween(position, target) > power.range) {
    return null;
  }

  return { phase: "windup", ticksLeft: power.windupTicks, direction: vectorTowards(position, target, 1) };
};

const advancedDash = (dash: Dash, { dashTicks, restTicks }: DashPower): Dash | null => {
  if (dash.ticksLeft > 1) {
    return { ...dash, ticksLeft: dash.ticksLeft - 1 };
  }

  switch (dash.phase) {
    case "windup":
      return { ...dash, phase: "dashing", ticksLeft: dashTicks };
    case "dashing":
      return { ...dash, phase: "resting", ticksLeft: restTicks };
    case "resting":
      return null;
  }
};
