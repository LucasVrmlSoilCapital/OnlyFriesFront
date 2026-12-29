import { ENEMIES, MAP, WAVES } from "./config";
import { SPLIT_COUNT } from "./defeatPowers";
import { createEnemy, healthAtWave } from "./enemies";
import { nextRandom } from "./random";
import { isInSight } from "./sight";
import { Enemy, EnemyKind, GameEvent, GameState, Point, StepResult, WaitingEnemy } from "./state";
import { tickDown } from "./tickDown";

const ORDINARY_WAVE_KINDS = Object.keys(WAVES.enemies) as (keyof typeof WAVES.enemies)[];

export const advanceWaves = (state: GameState): StepResult => {
  // Le temps avant la vague suivante compte à partir de l'arrivée du dernier ennemi.
  if (state.waitingEnemies.length > 0) {
    return { state: { ...state, ticksBeforeNextWave: WAVES.intervalTicks }, events: [] };
  }

  const ticksBeforeNextWave = tickDown(ticksToWait(state));
  // Tant que le boss est sur la carte, la vague suivante attend : deux boss ne s'y croisent jamais.
  if (ticksBeforeNextWave > 0 || isBossOnMap(state)) {
    return { state: { ...state, ticksBeforeNextWave }, events: [] };
  }

  return startNextWave(state);
};

/** Tant que le boss est sur la carte, des carottes le rejoignent : attendre sans bouger ne sert à rien. */
export const sendEscort = (state: GameState): StepResult => {
  if (!isBossOnMap(state)) {
    return { state: { ...state, ticksBeforeEscort: WAVES.boss.escortEveryTicks }, events: [] };
  }
  // Aucune carotte ne s'ajoute à une file : elles déferleraient toutes dès que la place se libère.
  if (state.waitingEnemies.length > 0) {
    return { state, events: [] };
  }

  const ticksBeforeEscort = tickDown(state.ticksBeforeEscort);
  if (ticksBeforeEscort > 0) {
    return { state: { ...state, ticksBeforeEscort }, events: [] };
  }

  const waitingEnemies = waitingEnemiesOf(escortKinds(), state.waveNumber);

  return { state: { ...state, waitingEnemies, ticksBeforeEscort: WAVES.boss.escortEveryTicks }, events: [] };
};

/** Fait arriver les ennemis en attente, dans l'ordre, tant qu'il reste de la place. */
export const admitWaitingEnemies = (state: GameState): StepResult => {
  let { randomState, nextId } = state;
  const enemies: Enemy[] = [...state.enemies];
  const waitingEnemies = [...state.waitingEnemies];
  const events: GameEvent[] = [];

  let freePlaces = WAVES.aliveLimit - enemies.reduce((places, { kind }) => places + placesOf(kind), 0);

  while (waitingEnemies.length > 0 && placesOf(waitingEnemies[0].kind) <= freePlaces) {
    const [{ kind, health }] = waitingEnemies.splice(0, 1);
    const spawn = pickSpawnPoint(randomState, ENEMIES[kind].radius, state.player.position);
    randomState = spawn.randomState;
    enemies.push(createEnemy({ id: nextId++, kind, position: spawn.position, health }));
    freePlaces -= placesOf(kind);
    if (ENEMIES[kind].isBoss) {
      events.push({ type: "bossArrived", wave: state.waveNumber });
    }
  }

  return { state: { ...state, randomState, nextId, enemies, waitingEnemies }, events };
};

// La pause courte attend que la vague soit battue en entier.
const ticksToWait = ({ enemies, ticksBeforeNextWave }: GameState): number =>
  enemies.length > 0 ? ticksBeforeNextWave : Math.min(ticksBeforeNextWave, WAVES.pauseTicks);

const isBossOnMap = ({ enemies }: GameState): boolean => enemies.some(({ kind }) => ENEMIES[kind].isBoss);

const startNextWave = (state: GameState): StepResult => {
  const wave = state.waveNumber + 1;

  return {
    state: {
      ...state,
      waitingEnemies: waitingEnemiesOf(kindsOfWave(wave), wave),
      waveNumber: wave,
      ticksBeforeNextWave: WAVES.intervalTicks,
    },
    events: [{ type: "waveStart", wave }],
  };
};

const escortKinds = (): EnemyKind[] => new Array<EnemyKind>(WAVES.boss.escortCarrots).fill("carrot");

const waitingEnemiesOf = (kinds: EnemyKind[], wave: number): WaitingEnemy[] =>
  kinds.map((kind) => ({ kind, health: healthAtWave(kind, wave) }));

// Un légume qui se divise tient la place de ceux qu'il va libérer : la limite vaut aussi après sa défaite.
const placesOf = (kind: EnemyKind): number => (ENEMIES[kind].power?.type === "split" ? SPLIT_COUNT : 1);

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

const kindsOfWave = (wave: number): EnemyKind[] => {
  if (isBossWave(wave)) {
    return ["sprout", ...escortKinds()];
  }

  return ORDINARY_WAVE_KINDS.flatMap((kind) => {
    const { firstWave, count, addedPerWave } = WAVES.enemies[kind];
    if (wave < firstWave) {
      return [];
    }

    // Arrondi vers le bas : à 0,3 par vague, un ennemi de plus toutes les trois ou quatre vagues.
    return new Array<EnemyKind>(count + Math.floor(addedPerWave * (wave - firstWave))).fill(kind);
  });
};

const isBossWave = (wave: number): boolean => wave % WAVES.boss.everyWaves === 0;
