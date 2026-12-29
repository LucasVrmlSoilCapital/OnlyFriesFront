import { DROPS, ENEMIES, PLAYER } from "./config";
import { circlesTouch } from "./geometry";
import { nextRandom } from "./random";
import { Drop, DropKind, GameEvent, GameState, Player, StepResult } from "./state";

export const removeDefeatedEnemies = (state: GameState): StepResult => {
  let { randomState, nextId, cholesterolScore } = state;
  const drops: Drop[] = [...state.drops];
  const events: GameEvent[] = [];
  const defeated = state.enemies.filter((enemy) => enemy.health <= 0);

  for (const { id, kind, position } of defeated) {
    const { points } = ENEMIES[kind];
    cholesterolScore += points;
    events.push({ type: "enemyDefeated", enemyId: id, kind, position, points });

    const roll = nextRandom(randomState);
    randomState = roll.randomState;
    const dropKind = dropKindFor(roll.value);
    if (dropKind !== null) {
      drops.push({ id: nextId++, kind: dropKind, position });
    }
  }

  const enemies = state.enemies.filter((enemy) => enemy.health > 0);

  return { state: { ...state, randomState, nextId, cholesterolScore, enemies, drops }, events };
};

export const pickUpDrops = (state: GameState): StepResult => {
  let { player } = state;
  const drops: Drop[] = [];
  const events: GameEvent[] = [];

  for (const drop of state.drops) {
    if (!isWithinReach(player, drop)) {
      drops.push(drop);
      continue;
    }

    player = applyDrop(player, drop.kind);
    events.push({ type: "pickup", kind: drop.kind, position: drop.position });
  }

  return { state: { ...state, player, drops }, events };
};

const dropKindFor = (roll: number): DropKind | null => {
  if (roll < DROPS.burgerChance) {
    return "burger";
  }
  if (roll < DROPS.burgerChance + DROPS.friesChance) {
    return "fries";
  }

  return null;
};

const isWithinReach = (player: Player, drop: Drop): boolean =>
  circlesTouch(
    { position: player.position, radius: PLAYER.radius },
    { position: drop.position, radius: DROPS.radius },
  );

const applyDrop = (player: Player, kind: DropKind): Player => {
  if (kind === "burger") {
    return { ...player, burgerCount: player.burgerCount + 1 };
  }

  return { ...player, vitamins: Math.max(0, player.vitamins - DROPS.friesVitamins) };
};
