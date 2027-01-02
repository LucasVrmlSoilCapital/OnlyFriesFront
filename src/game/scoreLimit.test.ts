import { HIGHEST_POINTS_PER_SECOND, POINTS_STEP } from "../../supabase/functions/_shared/gameScoreRules";
import { ENEMIES, SCORE_LIMIT, TICKS_PER_SECOND } from "./config";
import { createGame } from "./createGame";
import { distanceBetween } from "./geometry";
import { stepGame } from "./stepGame";
import { GameState, MoveDirection, Point, TickInput, UpgradeKind } from "./state";
import { gameAwaitingOffer, IDLE } from "./testGames";
import { isAwaitingUpgrade, UPGRADE_KINDS } from "./upgrades";

const SQUARE_WALK: MoveDirection[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
const TICKS_PER_SIDE = 45;
// Les cartes qui donnent le rythme le plus haut, une par boss battu, comme si chaque offre les proposait.
const STRONGEST_CARDS: UpgradeKind[] = ["salt", "multiShot", "blast"];

// Si le bot dépasse cette part de la limite, le test échoue : une partie honnête risquerait alors d'être marquée comme trichée.
const SAFE_SHARE_OF_LIMIT = 0.9;
// La moitié de ce que fait le bot aujourd'hui : sous ce rythme, il ne joue plus et le test ne prouve rien.
const LOWEST_BOT_POINTS_PER_SECOND = 10;
// La durée d'une longue partie réelle, assez courte pour que le test reste rapide.
const BOT_GAME_SECONDS = 10 * 60;
// Calculer la partie du bot prend plus que les 5 secondes que Vitest laisse par défaut à un test, surtout sur une machine chargée.
const BOT_TEST_TIMEOUT_MS = 60_000;

const nearestEnemyPosition = ({ enemies, player }: GameState): Point | null => {
  let nearest: Point | null = null;
  let shortestDistance = Infinity;

  for (const { position } of enemies) {
    const distance = distanceBetween(player.position, position);
    if (distance < shortestDistance) {
      nearest = position;
      shortestDistance = distance;
    }
  }

  return nearest;
};

/** La partie dont l'offre ne contient que la prochaine des cartes les plus fortes, tant qu'il en reste à prendre. */
const withStrongestOffer = (game: GameState): GameState => {
  const nextCard = STRONGEST_CARDS.find((kind) => game.upgrades[kind] === 0);

  return isAwaitingUpgrade(game) && nextCard ? gameAwaitingOffer(game, [nextCard]) : game;
};

/** Tourne en carré, tire et lance sur l'ennemi le plus proche, prend, parmi les cartes de l'offre, la première dans l'ordre de `UPGRADE_KINDS`. */
const botInput = (game: GameState): TickInput => {
  const target = nearestEnemyPosition(game);
  const move = SQUARE_WALK[Math.floor(game.tick / TICKS_PER_SIDE) % SQUARE_WALK.length];
  const chosenUpgrade = UPGRADE_KINDS.find((kind) => game.upgradeOffer.includes(kind));

  return { ...IDLE, move, shootAt: target, throwAt: target, chosenUpgrade };
};

const withoutDeath = (game: GameState): GameState => ({ ...game, isOver: false, player: { ...game.player, vitamins: 0 } });

const playBot = (seed: number, seconds: number): GameState => {
  let game = createGame(seed);

  while (game.tick < seconds * TICKS_PER_SECOND) {
    const offered = withStrongestOffer(game);
    game = withoutDeath(stepGame(offered, botInput(offered)).state);
  }

  return game;
};

describe("score limit", () => {
  test("the backend allows as many points per second as the settings of the game", () => {
    expect(HIGHEST_POINTS_PER_SECOND).toBe(SCORE_LIMIT.highestPointsPerSecond);
  });

  test("every enemy is worth a multiple of the step the backend asks of a score", () => {
    const pointsOfEachEnemy = Object.values(ENEMIES).map(({ points }) => points);

    expect(pointsOfEachEnemy.filter((points) => points % POINTS_STEP !== 0)).toEqual([]);
  });

  test("over ten minutes, a bot that cannot die keeps scoring and stays more than 10% under the limit", () => {
    const { cholesterolScore } = playBot(1, BOT_GAME_SECONDS);

    const pointsPerSecond = cholesterolScore / BOT_GAME_SECONDS;
    expect(pointsPerSecond).toBeGreaterThan(LOWEST_BOT_POINTS_PER_SECOND);
    expect(pointsPerSecond).toBeLessThan(SAFE_SHARE_OF_LIMIT * SCORE_LIMIT.highestPointsPerSecond);
  }, BOT_TEST_TIMEOUT_MS);
});
