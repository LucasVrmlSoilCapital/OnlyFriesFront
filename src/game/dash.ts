import { ENEMIES } from "./config";
import { distanceBetween, vectorTowards } from "./geometry";
import { Dash, DashPower, Enemy, Point } from "./state";

/** La charge d'un légume au tick suivant : il la commence à portée et hors d'une salve, puis élan, charge et repos se suivent. */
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
  // Au milieu d'une salve, le légume la finit avant de prendre son élan.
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
