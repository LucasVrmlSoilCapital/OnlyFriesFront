import { BURGER } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { keepInsideMap } from "./geometry";
import { GameEvent, GameState, ThrownBurger, StepResult, TickInput } from "./state";
import { tickDown } from "./tickDown";
import { burgerBlastRadius } from "./upgrades";

export const throwBurger = (state: GameState, { throwAt }: TickInput): StepResult => {
  const { player } = state;
  const cooldown = tickDown(player.burgerCooldownTicks);
  const cooledState = { ...state, player: { ...player, burgerCooldownTicks: cooldown } };
  if (throwAt === null || cooldown > 0 || player.burgerCount === 0) {
    return { state: cooledState, events: [] };
  }

  const target = keepInsideMap(throwAt, 0);
  const blastRadius = burgerBlastRadius(state.upgrades.blast);
  const burger = { id: state.nextId, thrownFrom: player.position, target, ticksLeft: BURGER.flightTicks, blastRadius };

  return {
    state: {
      ...cooledState,
      nextId: state.nextId + 1,
      player: { ...player, burgerCooldownTicks: BURGER.cooldownTicks, burgerCount: player.burgerCount - 1 },
      thrownBurgers: [...state.thrownBurgers, burger],
    },
    events: [{ type: "burgerThrown", position: player.position }],
  };
};

// Un burger passe au-dessus des décors : il n'agit qu'à l'endroit où il tombe.
export const flyBurgers = (state: GameState): StepResult => {
  let enemies = state.enemies;
  const thrownBurgers: ThrownBurger[] = [];
  const events: GameEvent[] = [];

  for (const burger of state.thrownBurgers) {
    const ticksLeft = burger.ticksLeft - 1;
    if (ticksLeft > 0) {
      thrownBurgers.push({ ...burger, ticksLeft });
      continue;
    }

    const explosion = explode(enemies, burger);
    enemies = explosion.enemies;
    events.push(...explosion.events);
  }

  return { state: { ...state, enemies, thrownBurgers }, events };
};

const explode = (enemies: GameState["enemies"], { target, blastRadius }: ThrownBurger) => {
  const blast = { position: target, radius: blastRadius };
  const hitEnemies = enemies.filter((enemy) => isHitBy(enemy, blast));
  const hitResult = hurtEnemies(enemies, hitEnemies, BURGER.damage);
  const explosion: GameEvent = { type: "explosion", position: target, radius: blastRadius };

  return { enemies: hitResult.enemies, events: [explosion, ...hitResult.events] };
};
