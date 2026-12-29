import { BoostKind, BOOSTS, GameState, TICKS_PER_SECOND } from "../../game";

export interface ActiveBoost {
  kind: BoostKind;
  secondsLeft: number;
}

/** Les chiffres d'une partie affichés autour du dessin. */
export interface GameStats {
  vitamins: number;
  score: number;
  wave: number;
  burgers: number;
  boosts: ActiveBoost[];
}

export const statsOf = ({ player, cholesterolScore, waveNumber, boostTicks }: GameState): GameStats => ({
  vitamins: player.vitamins,
  score: cholesterolScore,
  wave: waveNumber,
  burgers: player.burgerCount,
  boosts: activeBoostsOf(boostTicks),
});

const activeBoostsOf = (boostTicks: GameState["boostTicks"]): ActiveBoost[] =>
  (Object.keys(BOOSTS) as BoostKind[])
    .filter((kind) => boostTicks[kind] > 0)
    .map((kind) => ({ kind, secondsLeft: Math.ceil(boostTicks[kind] / TICKS_PER_SECOND) }));
