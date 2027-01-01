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

/** La partie avec ces améliorations aux niveaux dits. */
export const gameWithUpgrades = (game: GameState, upgrades: Partial<GameState["upgrades"]>): GameState => ({
  ...game,
  upgrades: { ...game.upgrades, ...upgrades },
});

/** La partie avec cette arme en main. */
export const gameWithWeapon = (game: GameState, weapon: WeaponKind): GameState => gameWithUpgrades(game, { [weapon]: 1 });

/** La partie qui attend que le joueur choisisse l'une de ces cartes. */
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

/** La mascotte en `position` à la vague 3, sans vague à venir avant longtemps. */
export const gameAtWave3 = (position: Point): GameState => ({ ...gameWithPlayerAt(position), waveNumber: 3, ticksBeforeNextWave: 10_000 });

/** La mascotte en `playerAt` et un ennemi à cette distance d'elle, à l'est, sans vague à venir avant longtemps. */
export const gameWithEnemyAtDistance = (kind: EnemyKind, { playerAt, distance }: { playerAt: Point; distance: number }): GameState =>
  addEnemy({ ...gameWithPlayerAt(playerAt), ticksBeforeNextWave: 10_000 }, kind, { x: playerAt.x + distance, y: playerAt.y });

/** Le chemin de cet ennemi vers la mascotte pendant ces ticks : négatif quand il recule. */
export const distanceWalkedTowardsPlayer = (kind: EnemyKind, { playerAt, distance, ticks }: { playerAt: Point; distance: number; ticks: number }): number => {
  const start = gameWithEnemyAtDistance(kind, { playerAt, distance });

  const { state } = play(start, ticks);

  return start.enemies[0].position.x - state.enemies[0].position.x;
};

/** La partie à l'arrivée de cette vague, avec la mascotte en `position`. */
export const playWaveAt = (position: Point, wave: number): StepResult =>
  play({ ...gameWithPlayerAt(position), waveNumber: wave - 1 }, WAVES.pauseTicks);

/** Le nombre d'ennemis d'une sorte que la vague amène, ceux qui attendent une place compris. */
export const countInWave = (wave: number, kind: EnemyKind): number => {
  const { state } = playWaveAt(createGame(1).player.position, wave);

  return [...state.enemies, ...state.waitingEnemies].filter((enemy) => enemy.kind === kind).length;
};

/** Les sortes d'ennemis qui arrivent à cette vague, sur une place vide. */
export const kindsAtWave = (wave: number): EnemyKind[] => {
  const game = { ...createGame(1), waveNumber: wave - 1 };

  return play(game, WAVES.pauseTicks).state.enemies.map((enemy) => enemy.kind);
};
