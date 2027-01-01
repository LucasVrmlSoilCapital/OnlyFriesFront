import { AMMUNITION, BIG_LEAF, ENEMIES, PLAYER, UPGRADES, VITAMINS, WAVES } from "./config";
import { isHitBy } from "./enemyHits";
import { circlesTouch } from "./geometry";
import { blastDamagesOn } from "./jump";
import { GameState, StepResult } from "./state";
import { tickDown } from "./tickDown";
import { hasPickle } from "./upgrades";

export const hurtPlayer = (state: GameState): StepResult => {
  const { player } = state;
  const playerCircle = { position: player.position, radius: PLAYER.radius };
  const touchingShots = state.enemyShots.filter((shot) =>
    circlesTouch(playerCircle, { position: shot.position, radius: AMMUNITION[shot.kind].radius }),
  );
  // La grande feuille, elle, continue son vol après avoir touché.
  const touchingBigLeaves = state.bigLeaves.filter((leaf) =>
    circlesTouch(playerCircle, { position: leaf.position, radius: BIG_LEAF.radius }),
  );
  const touchingEnemies = state.enemies.filter((enemy) => isHitBy(enemy, playerCircle));

  // Un projectile qui touche la mascotte disparaît même quand elle est protégée.
  const enemyShots = state.enemyShots.filter((shot) => !touchingShots.includes(shot));
  const protectedTicks = tickDown(player.protectedTicks);
  const pickleReturnTicks = tickDown(player.pickleReturnTicks);
  const tickedPlayer = { ...player, protectedTicks, pickleReturnTicks };
  const damages = [
    ...touchingEnemies.map((enemy) => ENEMIES[enemy.kind].contactDamage),
    ...touchingShots.map((shot) => AMMUNITION[shot.kind].damage),
    ...touchingBigLeaves.map(() => BIG_LEAF.damage),
    ...blastDamagesOn(state.enemies, playerCircle),
  ];
  if (protectedTicks > 0 || damages.length === 0) {
    return { state: { ...state, enemyShots, player: tickedPlayer }, events: [] };
  }

  if (hasPickle({ upgrades: state.upgrades, player: tickedPlayer })) {
    const playerWithUsedPickle = { ...tickedPlayer, protectedTicks: PLAYER.protectionTicks, pickleReturnTicks: UPGRADES.pickle.returnTicks };

    return { state: { ...state, enemyShots, player: playerWithUsedPickle }, events: [] };
  }

  const damage = damageAtWave(Math.max(...damages), state.waveNumber);
  const vitamins = Math.min(VITAMINS.full, player.vitamins + damage);
  const hurtPlayerState = { ...tickedPlayer, vitamins, protectedTicks: PLAYER.protectionTicks };

  return { state: { ...state, enemyShots, player: hurtPlayerState }, events: [{ type: "playerHit", damage }] };
};

export const endGameWhenFull = (state: GameState): StepResult => {
  if (state.player.vitamins < VITAMINS.full) {
    return { state, events: [] };
  }

  return { state: { ...state, isOver: true }, events: [{ type: "gameOver", score: state.cholesterolScore }] };
};

// Avant la première vague, les coups gardent leurs dégâts de départ.
const damageAtWave = (startingDamage: number, wave: number): number =>
  Math.round(startingDamage * (1 + WAVES.damageAddedPerWave * Math.max(0, wave - 1)));
