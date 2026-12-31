import { PLAYER, TICKS_PER_SECOND, VITAMINS } from "./config";
import { circlesTouch } from "./geometry";
import { GameState, GroundZone, Point, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Les zones un tick plus tard, sans celles dont le temps est fini. */
export const wearOffZones = (zones: GroundZone[]): GroundZone[] =>
  zones.map((zone) => ({ ...zone, ticksLeft: tickDown(zone.ticksLeft) })).filter((zone) => zone.ticksLeft > 0);

/**
 * Dans l'une de ces zones, les vitamines montent, même sous la protection qui suit un coup, et sans la déclencher.
 * Plusieurs zones ne s'additionnent pas.
 */
export const fillVitaminsInZones = (
  state: GameState,
  zones: GroundZone[],
  { radius, vitaminsPerSecond }: { radius: number; vitaminsPerSecond: number },
): StepResult => {
  if (!isTouchingZone(state.player.position, zones, radius)) {
    return { state, events: [] };
  }

  return fillVitaminsForOneTick(state, vitaminsPerSecond);
};

export const fillVitaminsForOneTick = (state: GameState, vitaminsPerSecond: number): StepResult => {
  const { player, tick } = state;
  const vitamins = Math.min(VITAMINS.full, player.vitamins + vitaminsOfTick(tick, vitaminsPerSecond));

  return { state: { ...state, player: { ...player, vitamins } }, events: [] };
};

export const isTouchingZone = (player: Point, zones: GroundZone[], radius: number): boolean =>
  zones.some(({ position }) => circlesTouch({ position: player, radius: PLAYER.radius }, { position, radius }));

// Des vitamines entières : sur une seconde, les parts des ticks font `vitaminsPerSecond` au total.
const vitaminsOfTick = (tick: number, vitaminsPerSecond: number): number =>
  vitaminsUpTo(tick, vitaminsPerSecond) - vitaminsUpTo(tick - 1, vitaminsPerSecond);

const vitaminsUpTo = (tick: number, vitaminsPerSecond: number): number => Math.floor((tick * vitaminsPerSecond) / TICKS_PER_SECOND);
