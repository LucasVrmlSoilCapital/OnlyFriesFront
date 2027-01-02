import { BOOST_KINDS, BoostKind, BossKind, ENEMIES, GameState, potReloadTicks, SPRINT, TICKS_PER_SECOND } from "../../game";

export interface ActiveBoost {
  kind: BoostKind;
  secondsLeft: number;
}

export interface BossLife {
  kind: BossKind;
  health: number;
  maxHealth: number;
}

/** The figures of a game shown around the drawing. */
export interface GameStats {
  vitamins: number;
  score: number;
  wave: number;
  burgers: number;
  /** The shots left in the ketchup pot. */
  shotsLeft: number;
  /** The progress of the pot's reload, `null` when the pot is not reloading. */
  reloadPercent: number | null;
  boosts: ActiveBoost[];
  /** The fighting bosses, in their order of arrival. */
  bosses: BossLife[];
  upgrades: GameState["upgrades"];
  /** The seconds before the worn gherkin returns, zero when no return is running. */
  pickleReturnSeconds: number;
  isAutoShootingOn: boolean;
  /** What is left of the sprint meter. */
  sprintPercent: number;
}

// The meter moves in steps: the screen around the drawing is not rebuilt at each tick.
const SPRINT_PERCENT_STEP = 5;
const RELOAD_PERCENT_STEP = 10;

/** The share of the pot's reload already done, from 0 to 1, `null` when the pot is not reloading. */
export const reloadProgressOf = ({ player, upgrades }: Pick<GameState, "player" | "upgrades">): number | null => {
  if (player.reloadTicksLeft === 0) {
    return null;
  }

  const reloadTicks = potReloadTicks(upgrades.bigPot);

  return (reloadTicks - player.reloadTicksLeft) / reloadTicks;
};

/** `isAutoShootingOn` comes from the controls: the rules do not know who aims. */
export const statsOf = (
  { player, cholesterolScore, waveNumber, boostTicks, enemies, upgrades }: GameState,
  isAutoShootingOn = false,
): GameStats => ({
  vitamins: player.vitamins,
  score: cholesterolScore,
  wave: waveNumber,
  burgers: player.burgerCount,
  shotsLeft: player.shotsLeft,
  reloadPercent: reloadPercentOf({ player, upgrades }),
  boosts: activeBoostsOf(boostTicks),
  bosses: bossLivesOf(enemies),
  upgrades,
  pickleReturnSeconds: secondsLeftOf(player.pickleReturnTicks),
  isAutoShootingOn,
  sprintPercent: steppedPercentOf(player.sprintGauge, SPRINT.refillTicks, SPRINT_PERCENT_STEP),
});

const reloadPercentOf = (game: Pick<GameState, "player" | "upgrades">): number | null => {
  const reloadProgress = reloadProgressOf(game);

  return reloadProgress === null ? null : steppedPercentOf(reloadProgress, 1, RELOAD_PERCENT_STEP);
};

// Rounded up to the next step.
const steppedPercentOf = (part: number, whole: number, step: number): number => Math.ceil((100 * part) / whole / step) * step;

const bossLivesOf = (enemies: GameState["enemies"]): BossLife[] =>
  enemies
    .filter((enemy) => ENEMIES[enemy.kind].isBoss)
    // The type of a vegetable whose setting says it is a boss.
    .map(({ kind, health, maxHealth }) => ({ kind: kind as BossKind, health, maxHealth }));

const activeBoostsOf = (boostTicks: GameState["boostTicks"]): ActiveBoost[] =>
  BOOST_KINDS.filter((kind) => boostTicks[kind] > 0)
    .map((kind) => ({ kind, secondsLeft: secondsLeftOf(boostTicks[kind]) }));

const secondsLeftOf = (ticks: number): number => Math.ceil(ticks / TICKS_PER_SECOND);
