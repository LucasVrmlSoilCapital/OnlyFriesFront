// Rules of the game's scores, as plain functions: the front's tests run them too.

// Must match the game's setting (SCORE_LIMIT): a front test compares the two.
export const HIGHEST_POINTS_PER_SECOND = 34;

// A token kept for hours does not allow an unlimited score.
const LONGEST_COUNTED_SECONDS = 60 * 60;

// Each enemy beaten gives a multiple of this number: another score does not come from the game.
export const POINTS_STEP = 5;

// The `score` column is a 4-byte integer: a bigger score would make the save fail, and the cheater would see it.
const LARGEST_STORABLE_SCORE = 2_147_483_647;

const LINES_PER_SCOREBOARD = 5;

const PLACES_ON_PODIUM = 3;

export interface StartedGame {
  userId: string;
  startedAtMs: number;
  isEnded: boolean;
}

/** The end of a game as the browser announces it: the score and the wave are not checked yet. */
export interface EndOfGame {
  userId: string;
  score: unknown;
  wave: unknown;
  nowMs: number;
}

export type Refusal = "unknown_game" | "other_player" | "already_ended" | "invalid_score";

/** An accepted end of game also gives the score to save and whether it proves cheating. */
export type Verdict<Game extends StartedGame> =
  | { refusal: Refusal }
  | { refusal: null; game: Game; score: number; isCheated: boolean };

export const checkEndOfGame = <Game extends StartedGame>(
  game: Game | null,
  { userId, score, wave, nowMs }: EndOfGame,
): Verdict<Game> => {
  if (game === null) {
    return { refusal: "unknown_game" };
  }
  if (game.userId !== userId) {
    return { refusal: "other_player" };
  }
  if (game.isEnded) {
    return { refusal: "already_ended" };
  }
  if (!isCount(score) || !isCount(wave)) {
    return { refusal: "invalid_score" };
  }

  const isCheated = isProofOfCheat(score, nowMs - game.startedAtMs);

  return { refusal: null, game, score: Math.min(score, LARGEST_STORABLE_SCORE), isCheated };
};

interface Membership {
  userId: string;
  ownerId: string;
  hasOrder: boolean;
}

export const isInSession = ({ userId, ownerId, hasOrder }: Membership): boolean => userId === ownerId || hasOrder;

/** The game's session, read by `readSession` when a code is given. Without a code, the game has none. */
export const readSessionOfNewGame = async <Session>(
  code: string | undefined,
  readSession: (code: string) => Promise<Session>,
): Promise<Session | { id: null }> => (code ? readSession(code) : { id: null });

export interface PlayerScore {
  userId: string;
  score: number;
  isCheated: boolean;
}

export interface GameScore extends PlayerScore {
  // `null` for a game played outside a session.
  sessionId: number | null;
}

interface RankedScore {
  userId: string;
  score: number;
  rank: number;
  isMe: boolean;
}

export interface ScoreboardLine extends Omit<RankedScore, "rank"> {
  // `null` for a cheated game shown to another person: it takes no rank.
  rank: number | null;
}

/**
 * The best score of each person, from highest to lowest: the top five, then the player's line
 * when it is further down, then the best cheated score of each other person, without a rank. The player's own
 * cheated games count like honest ones. The scores arrive in the order they were made.
 */
export const rankScores = (scores: PlayerScore[], playerId: string): ScoreboardLine[] =>
  rankFullScoreboard(scores, playerId).filter(isShownAtEndOfGame);

/**
 * The full scoreboard of the scores received, as seen by this player: each person's best honest score with its rank,
 * then the best cheated score of each other person, without a rank. The player's own cheated games count like
 * honest ones.
 */
export const rankFullScoreboard = (scores: PlayerScore[], playerId: string): ScoreboardLine[] => [
  ...rankedLines(scores, playerId),
  ...unrankedCheatedLines(scores, playerId),
];

/** The scoreboards of the end of a game. A game outside a session only has the all-time one. */
export const rankScoreboards = (
  scores: GameScore[],
  { sessionId, playerId }: { sessionId: number | null; playerId: string },
): { sessionTop: ScoreboardLine[] | null; allTimeTop: ScoreboardLine[] } => {
  const allTimeTop = rankScores(scores, playerId);
  if (sessionId === null) {
    return { sessionTop: null, allTimeTop };
  }

  const sessionScores = scores.filter((score) => score.sessionId === sessionId);

  return { sessionTop: rankScores(sessionScores, playerId), allTimeTop };
};

/** The top three of a session: neither the player's line further down nor the others' cheated scores are added. */
export const rankPodium = (
  scores: GameScore[],
  { sessionId, playerId }: { sessionId: number; playerId: string },
): RankedScore[] => {
  const sessionScores = scores.filter((score) => score.sessionId === sessionId);

  return rankedLines(sessionScores, playerId).slice(0, PLACES_ON_PODIUM);
};

/** What a scoreboard shows of a person. `name` is `null` when their account gives no name. */
export interface ShownPerson {
  name: string | null;
  accessoryIds: string[];
}

interface PersonScoreLine {
  rank: number | null;
  score: number;
  name: string | null;
  accessory_ids: string[];
  is_me: boolean;
}

export function withPeople(lines: ScoreboardLine[], people: Map<string, ShownPerson>): PersonScoreLine[] {
  return lines.map(({ userId, rank, score, isMe }) => {
    // readPeople reads every person of the lines, but the type of a Map does not say so: the default values are never used.
    const person = people.get(userId);

    return { rank, score, name: person?.name ?? null, accessory_ids: person?.accessoryIds ?? [], is_me: isMe };
  });
}

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

const isProofOfCheat = (score: number, elapsedMs: number): boolean =>
  score % POINTS_STEP !== 0 || score > highestScoreAfter(elapsedMs);

const highestScoreAfter = (elapsedMs: number): number => {
  const countedSeconds = Math.min(elapsedMs / 1000, LONGEST_COUNTED_SECONDS);

  return Math.floor(countedSeconds * HIGHEST_POINTS_PER_SECOND);
};

const isShownAtEndOfGame = ({ rank, isMe }: ScoreboardLine): boolean =>
  rank === null || rank <= LINES_PER_SCOREBOARD || isMe;

/** The lines that have a rank, as seen by this player: the cheated games of others are not among them. */
const rankedLines = (scores: PlayerScore[], playerId: string): RankedScore[] => {
  const rankableScores = scores.filter((score) => !isCheatedByAnotherPerson(score, playerId));

  return bestOfEach(rankableScores).map(({ userId, score }, index) => ({
    userId,
    score,
    rank: index + 1,
    isMe: userId === playerId,
  }));
};

const unrankedCheatedLines = (scores: PlayerScore[], playerId: string): ScoreboardLine[] => {
  const cheatedScores = scores.filter((score) => isCheatedByAnotherPerson(score, playerId));

  return bestOfEach(cheatedScores).map(({ userId, score }) => ({ userId, score, rank: null, isMe: false }));
};

const isCheatedByAnotherPerson = ({ userId, isCheated }: PlayerScore, playerId: string): boolean =>
  isCheated && userId !== playerId;

// The sort keeps the order of arrival between two equal scores: the first one made stays ahead.
const bestOfEach = (scores: PlayerScore[]): PlayerScore[] => {
  const highestFirst = [...scores].sort((first, second) => second.score - first.score);

  const bestByPlayer = new Map<string, PlayerScore>();
  highestFirst.forEach((playerScore) => {
    if (!bestByPlayer.has(playerScore.userId)) {
      bestByPlayer.set(playerScore.userId, playerScore);
    }
  });

  return Array.from(bestByPlayer.values());
};
