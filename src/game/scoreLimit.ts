import { BOOSTS, ENEMIES, KETCHUP, SCORE_LIMIT, TICKS_PER_SECOND } from "./config";

/**
 * Le plus de points par seconde qu'une partie peut gagner avec ces réglages : le tir le plus rapide, sans un
 * raté, sur l'ennemi qui rapporte le plus par point de vie, puis la marge des burgers.
 */
export const highestPointsPerSecond = (): number => {
  const fastestCooldownTicks = Math.min(KETCHUP.cooldownTicks, BOOSTS.samurai.cooldownTicks);
  const damagePerSecond = (TICKS_PER_SECOND / fastestCooldownTicks) * KETCHUP.damage;
  const pointsPerHealth = Object.values(ENEMIES).map(({ points, health }) => points / health);

  return Math.round(damagePerSecond * Math.max(...pointsPerHealth) * SCORE_LIMIT.burgerFactor);
};
