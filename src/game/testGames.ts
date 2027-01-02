import { WAVES } from "./config";
import { createGame } from "./createGame";
import { createDrop } from "./drops";
import { createEnemy } from "./enemies";
import { stepGame } from "./stepGame";
import { DropKind, EnemyKind, GameEvent, GameState, Point, StepResult, TickInput, UpgradeKind, WeaponKind } from "./state";

export const IDLE: TickInput = { move: { x: 0, y: 0 }, shootAt: null, isAutoShot: false, throwAt: null, isReloadKeyPressed: false, isSprintKeyHeld: false };

export const gameWithPlayerAt = (position: Point): GameState => {
  const game = createGame(1);

  return { ...game, player: { ...game.player, position } };
};

export const movePlayerTo = (game: GameState, position: Point): GameState => ({
  ...game,
  player: { ...game.player, position },
});

export const addEnemy = (game: GameState, kind: EnemyKind, position: Point): GameState => {
  const enemy = createEnemy({ id: game.nextId, kind, position });

  return { ...game, nextId: game.nextId + 1, enemies: [...game.enemies, enemy] };
};

export const addDrop = (game: GameState, kind: DropKind, position: Point): GameState => {
  const drop = createDrop({ id: game.nextId, kind, position });

  return { ...game, nextId: game.nextId + 1, drops: [...game.drops, drop] };
};

/** The game with these upgrades at the given levels. */
export const gameWithUpgrades = (game: GameState, upgrades: Partial<GameState["upgrades"]>): GameState => ({
  ...game,
  upgrades: { ...game.upgrades, ...upgrades },
});

/** The game with this weapon in hand. */
export const gameWithWeapon = (game: GameState, weapon: WeaponKind): GameState => gameWithUpgrades(game, { [weapon]: 1 });

/** The game waiting for the player to choose one of these cards. */
export const gameAwaitingOffer = (game: GameState, offer: UpgradeKind[]): GameState => ({
  ...game,
  upgradeOfferTicks: 0,
  upgradeOffer: offer,
});

export const play = (start: GameState, ticks: number, input: TickInput = IDLE): StepResult => {
  let state = start;
  const events: GameEvent[] = [];

  for (let tick = 0; tick < ticks; tick++) {
    const result = stepGame(state, input);
    state = result.state;
    events.push(...result.events);
  }

  return { state, events };
};

/** The mascot at `position` at wave 3, with no wave coming for a long time. */
export const gameAtWave3 = (position: Point): GameState => ({ ...gameWithPlayerAt(position), waveNumber: 3, ticksBeforeNextWave: 10_000 });

/**
 * The mascot at `playerAt` and an enemy at this distance from her, to the east, with no wave coming for a long time.
 */
export const gameWithEnemyAtDistance = (kind: EnemyKind, { playerAt, distance }: { playerAt: Point; distance: number }): GameState =>
  addEnemy({ ...gameWithPlayerAt(playerAt), ticksBeforeNextWave: 10_000 }, kind, { x: playerAt.x + distance, y: playerAt.y });

/** The way this enemy covers toward the mascot during these ticks: negative when it moves back. */
export const distanceWalkedTowardsPlayer = (kind: EnemyKind, { playerAt, distance, ticks }: { playerAt: Point; distance: number; ticks: number }): number => {
  const start = gameWithEnemyAtDistance(kind, { playerAt, distance });

  const { state } = play(start, ticks);

  return start.enemies[0].position.x - state.enemies[0].position.x;
};

/** The game at the arrival of this wave, with the mascot at `position`. */
export const playWaveAt = (position: Point, wave: number): StepResult =>
  play({ ...gameWithPlayerAt(position), waveNumber: wave - 1 }, WAVES.pauseTicks);

/** The number of enemies of a kind the wave brings, those waiting for a place included. */
export const countInWave = (wave: number, kind: EnemyKind): number => {
  const { state } = playWaveAt(createGame(1).player.position, wave);

  return [...state.enemies, ...state.waitingEnemies].filter((enemy) => enemy.kind === kind).length;
};

/** The kinds of enemies that arrive at this wave, on an empty square. */
export const kindsAtWave = (wave: number): EnemyKind[] => {
  const game = { ...createGame(1), waveNumber: wave - 1 };

  return play(game, WAVES.pauseTicks).state.enemies.map((enemy) => enemy.kind);
};
