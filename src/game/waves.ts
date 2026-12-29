import { ENEMIES, MAP, WAVES } from "./config";
import { createEnemy } from "./enemies";
import { nextRandom } from "./random";
import { isInSight } from "./sight";
import { Enemy, EnemyKind, GameState, Point, StepResult } from "./state";
import { tickDown } from "./tickDown";

const ORDINARY_WAVE_KINDS = Object.keys(WAVES.enemies) as (keyof typeof WAVES.enemies)[];

export const advanceWaves = (state: GameState): StepResult => {
  const ticksBeforeNextWave = tickDown(ticksToWait(state));
  if (ticksBeforeNextWave > 0) {
    return { state: { ...state, ticksBeforeNextWave }, events: [] };
  }

  return startNextWave(state);
};

const ticksToWait = ({ enemies, ticksBeforeNextWave }: GameState): number =>
  enemies.length > 0 ? ticksBeforeNextWave : Math.min(ticksBeforeNextWave, WAVES.pauseTicks);

const startNextWave = (state: GameState): StepResult => {
  const wave = state.waveNumber + 1;
  let { randomState, nextId } = state;
  const enemies: Enemy[] = [];
  const hasBoss = isBossWave(wave);

  for (const kind of kindsOfWave(wave)) {
    const spawn = pickSpawnPoint(randomState, ENEMIES[kind].radius, state.player.position);
    randomState = spawn.randomState;
    enemies.push(createEnemy({ id: nextId++, kind, position: spawn.position, health: healthAt(kind, wave) }));
  }

  return {
    state: {
      ...state,
      randomState,
      nextId,
      enemies: [...state.enemies, ...enemies],
      waveNumber: wave,
      ticksBeforeNextWave: WAVES.intervalTicks,
    },
    events: [{ type: "waveStart", wave }, ...(hasBoss ? [{ type: "bossArrived" as const, wave }] : [])],
  };
};

const isBossWave = (wave: number): boolean => wave % WAVES.boss.everyWaves === 0;

const kindsOfWave = (wave: number): EnemyKind[] => {
  if (isBossWave(wave)) {
    return ["sprout", ...new Array<EnemyKind>(WAVES.boss.escortCarrots).fill("carrot")];
  }

  return ORDINARY_WAVE_KINDS.flatMap((kind) => {
    const { firstWave, count, addedPerWave } = WAVES.enemies[kind];
    if (wave < firstWave) {
      return [];
    }

    // Arrondi vers le bas : à 0,5 par vague, un ennemi de plus toutes les deux vagues.
    return new Array<EnemyKind>(count + Math.floor(addedPerWave * (wave - firstWave))).fill(kind);
  });
};

// Un point d'un bord que le joueur ne voit pas : le tirage recommence tant que le point est à l'écran.
const pickSpawnPoint = (randomState: number, radius: number, player: Point) => {
  let nextRandomState = randomState;
  let position: Point;

  do {
    const side = nextRandom(nextRandomState);
    const along = nextRandom(side.randomState);
    const edgePoints = pointsOnEdges(along.value, radius);
    position = edgePoints[Math.floor(side.value * edgePoints.length)];
    nextRandomState = along.randomState;
  } while (isInSight(position, player));

  return { position, randomState: nextRandomState };
};

const healthAt = (kind: EnemyKind, wave: number): number => {
  const { health, isBoss } = ENEMIES[kind];

  return isBoss ? health * (wave / WAVES.boss.everyWaves) : health;
};

// Un point par bord de la carte.
const pointsOnEdges = (ratio: number, radius: number): Point[] => {
  const x = radius + ratio * (MAP.width - 2 * radius);
  const y = radius + ratio * (MAP.height - 2 * radius);

  return [
    { x, y: radius },
    { x, y: MAP.height - radius },
    { x: radius, y },
    { x: MAP.width - radius, y },
  ];
};
