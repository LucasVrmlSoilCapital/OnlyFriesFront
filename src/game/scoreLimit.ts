import { BOOSTS, ENEMIES, KETCHUP, SCORE_LIMIT, TICKS_PER_SECOND, UPGRADES } from "./config";
import { ketchupPerShot, shotCooldownFactor } from "./upgrades";

/**
 * La limite de points par seconde acceptée avec ces réglages : le tir le plus rapide et le plus
 * fourni, sans un raté, sur l'ennemi qui rapporte le plus par point de vie, puis la marge des burgers.
 */
export const highestPointsPerSecond = (): number => {
  const fastestCooldownTicks = Math.min(KETCHUP.cooldownTicks, BOOSTS.samurai.cooldownTicks);
  const levels = Array.from({ length: UPGRADES.highestLevel + 1 }, (_, level) => level);
  const ketchupPerCooldown = Math.max(...levels.map((level) => ketchupPerShot(level) / shotCooldownFactor(level)));
  const damagePerSecond = (TICKS_PER_SECOND / fastestCooldownTicks) * KETCHUP.damage * ketchupPerCooldown;
  const pointsPerHealth = Object.values(ENEMIES).map(({ points, health }) => points / health);

  return Math.round(damagePerSecond * Math.max(...pointsPerHealth) * SCORE_LIMIT.burgerFactor);
};
