import { BOOST_KINDS, BoostKind, BossKind, ENEMIES, GameState, SPRINT, TICKS_PER_SECOND } from "../../game";

export interface ActiveBoost {
  kind: BoostKind;
  secondsLeft: number;
}

export interface BossLife {
  kind: BossKind;
  health: number;
  maxHealth: number;
}

/** Les chiffres d'une partie affichés autour du dessin. */
export interface GameStats {
  vitamins: number;
  score: number;
  wave: number;
  burgers: number;
  boosts: ActiveBoost[];
  /** Les boss au combat, dans leur ordre d'arrivée. */
  bosses: BossLife[];
  upgrades: GameState["upgrades"];
  isAutoShootingOn: boolean;
  /** Ce qu'il reste de la jauge de sprint. */
  sprintPercent: number;
}

// La jauge avance par paliers : l'écran autour du dessin n'est pas refait à chaque tick.
const SPRINT_PERCENT_STEP = 5;

/** `isAutoShootingOn` vient des commandes : les règles ignorent qui vise. */
export const statsOf = (
  { player, cholesterolScore, waveNumber, boostTicks, enemies, upgrades }: GameState,
  isAutoShootingOn = false,
): GameStats => ({
  vitamins: player.vitamins,
  score: cholesterolScore,
  wave: waveNumber,
  burgers: player.burgerCount,
  boosts: activeBoostsOf(boostTicks),
  bosses: bossLivesOf(enemies),
  upgrades,
  isAutoShootingOn,
  sprintPercent: steppedPercentOf(player.sprintGauge, SPRINT.refillTicks, SPRINT_PERCENT_STEP),
});

// Arrondi au palier du dessus.
const steppedPercentOf = (part: number, whole: number, step: number): number => Math.ceil((100 * part) / whole / step) * step;

const bossLivesOf = (enemies: GameState["enemies"]): BossLife[] =>
  enemies
    .filter((enemy) => ENEMIES[enemy.kind].isBoss)
    // Le type d'un légume dont le réglage dit qu'il est un boss.
    .map(({ kind, health, maxHealth }) => ({ kind: kind as BossKind, health, maxHealth }));

const activeBoostsOf = (boostTicks: GameState["boostTicks"]): ActiveBoost[] =>
  BOOST_KINDS.filter((kind) => boostTicks[kind] > 0)
    .map((kind) => ({ kind, secondsLeft: Math.ceil(boostTicks[kind] / TICKS_PER_SECOND) }));
