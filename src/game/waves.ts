import { ENEMIES, MAP, WAVES } from "./config";
import { createEnemy } from "./enemies";
import { distanceBetween } from "./geometry";
import { nextRandom } from "./random";
import { Enemy, EnemyKind, GameState, Point, StepResult } from "./state";
import { tickDown } from "./tickDown";

const ORDINARY_WAVE_KINDS = Object.keys(WAVES.enemies) as (keyof typeof WAVES.enemies)[];

export const advanceWaves = (state: GameState): StepResult => {
  if (state.enemies.length > 0) {
    return { state, events: [] };
  }

  const ticksBeforeNextWave = tickDown(state.ticksBeforeNextWave);
  if (ticksBeforeNextWave > 0) {
    return { state: { ...state, ticksBeforeNextWave }, events: [] };
  }

  return startNextWave(state);
};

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
      enemies,
      waveNumber: wave,
      ticksBeforeNextWave: WAVES.pauseTicks,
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

    return new Array<EnemyKind>(count + addedPerWave * (wave - firstWave)).fill(kind);
  });
};

const pickSpawnPoint = (randomState: number, radius: number, player: Point) => {
  const side = nextRandom(randomState);
  const along = nextRandom(side.randomState);
  const edgePoints = pointsOnEdges(along.value, radius);
  const onEdge = edgePoints[Math.floor(side.value * edgePoints.length)];

  // Trop près du joueur, l'ennemi arrive au point opposé de la carte.
  const isTooClose = distanceBetween(onEdge, player) < WAVES.minimumSpawnDistance;
  const position = isTooClose ? { x: MAP.width - onEdge.x, y: MAP.height - onEdge.y } : onEdge;

  return { position, randomState: along.randomState };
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
