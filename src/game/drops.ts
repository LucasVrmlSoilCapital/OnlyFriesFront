import { isBoost, startBoost } from "./boosts";
import { DROPS, ENEMIES, PLAYER } from "./config";
import { circlesTouch } from "./geometry";
import { nextRandom } from "./random";
import { BoostKind, Drop, DropKind, GameEvent, GameState, Player, StepResult } from "./state";
import { tickDown } from "./tickDown";

export const createDrop = ({ id, kind, position }: Omit<Drop, "ticksLeft">): Drop => {
  const ticksLeft = kind === "fries" ? DROPS.friesLastingTicks : null;

  return { id, kind, position, ticksLeft };
};

export const wearOffDrops = (state: GameState): StepResult => {
  const drops = state.drops.map(ageDrop).filter((drop) => drop.ticksLeft !== 0);

  return { state: { ...state, drops }, events: [] };
};

export const removeDefeatedEnemies = (state: GameState): StepResult => {
  let { randomState, nextId, cholesterolScore } = state;
  const drops: Drop[] = [...state.drops];
  const events: GameEvent[] = [];
  const defeated = state.enemies.filter((enemy) => enemy.health <= 0);

  for (const { id, kind, position } of defeated) {
    const { points, isBoss } = ENEMIES[kind];
    cholesterolScore += points;
    events.push({ type: "enemyDefeated", enemyId: id, kind, position, points });

    const roll = nextRandom(randomState);
    randomState = roll.randomState;
    const dropKind = isBoss ? sureDropFor(roll.value) : dropKindFor(roll.value);
    if (dropKind !== null) {
      drops.push(createDrop({ id: nextId++, kind: dropKind, position }));
    }
  }

  const enemies = state.enemies.filter((enemy) => enemy.health > 0);

  return { state: { ...state, randomState, nextId, cholesterolScore, enemies, drops }, events };
};

export const pickUpDrops = (state: GameState): StepResult => {
  let { player, boostTicks } = state;
  const drops: Drop[] = [];
  const events: GameEvent[] = [];

  for (const drop of state.drops) {
    if (!isWithinReach(player, drop)) {
      drops.push(drop);
      continue;
    }

    if (isBoost(drop.kind)) {
      boostTicks = startBoost(boostTicks, drop.kind, state.upgrades.doubleSauce);
    } else {
      player = applyDrop(player, drop.kind);
    }
    events.push({ type: "pickup", kind: drop.kind, position: drop.position });
  }

  return { state: { ...state, player, boostTicks, drops }, events };
};

const ageDrop = (drop: Drop): Drop =>
  drop.ticksLeft === null ? drop : { ...drop, ticksLeft: tickDown(drop.ticksLeft) };

// Les chances se suivent sur l'intervalle de 0 à 1 : un tirage au-delà de leur somme ne lâche rien.
const DROP_CHANCES: { kind: DropKind; chance: number }[] = [
  { kind: "burger", chance: DROPS.burgerChance },
  { kind: "fries", chance: DROPS.friesChance },
  { kind: "mayo", chance: DROPS.mayoChance },
  { kind: "samurai", chance: DROPS.samuraiChance },
];

const dropKindFor = (roll: number): DropKind | null => {
  let upperBound = 0;
  for (const { kind, chance } of DROP_CHANCES) {
    upperBound += chance;
    if (roll < upperBound) {
      return kind;
    }
  }

  return null;
};

// Le tirage choisit parmi les objets, à chances égales.
const sureDropFor = (roll: number): DropKind => DROP_CHANCES[Math.floor(roll * DROP_CHANCES.length)].kind;

const isWithinReach = (player: Player, drop: Drop): boolean =>
  circlesTouch(
    { position: player.position, radius: PLAYER.radius },
    { position: drop.position, radius: DROPS.radius },
  );

const applyDrop = (player: Player, kind: Exclude<DropKind, BoostKind>): Player => {
  if (kind === "burger") {
    return { ...player, burgerCount: player.burgerCount + 1 };
  }

  return { ...player, vitamins: Math.max(0, player.vitamins - DROPS.friesVitamins) };
};
