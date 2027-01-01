// Règles des scores du jeu, en fonctions simples : les tests du front les lancent aussi.

// Doit suivre le réglage du jeu (SCORE_LIMIT) : un test du front compare les deux.
export const HIGHEST_POINTS_PER_SECOND = 25;

// Un jeton gardé des heures n'ouvre pas un score sans limite.
const LONGEST_COUNTED_SECONDS = 2 * 60 * 60;

// Chaque ennemi battu rapporte un multiple de ce nombre : un autre score ne vient pas du jeu.
export const POINTS_STEP = 5;

// La colonne `score` est un entier de 4 octets : un score plus grand ferait échouer l'enregistrement, et le tricheur le verrait.
const LARGEST_STORABLE_SCORE = 2_147_483_647;

const LINES_PER_SCOREBOARD = 5;

const PLACES_ON_PODIUM = 3;

export interface StartedGame {
  userId: string;
  startedAtMs: number;
  isEnded: boolean;
}

/** La fin de partie annoncée par le navigateur : le score et la vague ne sont pas encore vérifiés. */
export interface EndOfGame {
  userId: string;
  score: unknown;
  wave: unknown;
  nowMs: number;
}

export type Refusal = "unknown_game" | "other_player" | "already_ended" | "invalid_score";

/** Une fin de partie acceptée dit aussi le score à enregistrer et s'il prouve une triche. */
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

/** La session de la partie, lue par `readSession` quand un code est donné. Sans code, la partie n'en a aucune. */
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
  // `null` pour une partie jouée hors session.
  sessionId: number | null;
}

interface RankedScore {
  userId: string;
  score: number;
  rank: number;
  isMe: boolean;
}

export interface ScoreboardLine extends Omit<RankedScore, "rank"> {
  // `null` pour une partie trichée montrée à une autre personne : elle ne prend aucune place.
  rank: number | null;
}

/**
 * Le meilleur score de chaque personne, du plus haut au plus bas : les cinq premiers, puis la ligne du joueur
 * quand elle est plus loin, puis le meilleur score triché de chaque autre personne, sans place. Les parties trichées
 * du joueur comptent comme les honnêtes. Les scores arrivent dans l'ordre où ils ont été faits.
 */
export const rankScores = (scores: PlayerScore[], playerId: string): ScoreboardLine[] => {
  const allRankedLines = rankedLines(scores, playerId);
  const shownRankedLines = allRankedLines.filter((line) => line.rank <= LINES_PER_SCOREBOARD || line.isMe);

  return [...shownRankedLines, ...unrankedCheatedLines(scores, playerId)];
};

/**
 * Le classement complet des scores reçus, vu par ce joueur : le meilleur score honnête de chaque personne avec sa place,
 * puis le meilleur score triché de chaque autre personne, sans place. Les parties trichées du joueur comptent comme les
 * honnêtes.
 */
export const rankFullScoreboard = (scores: PlayerScore[], playerId: string): ScoreboardLine[] => [
  ...rankedLines(scores, playerId),
  ...unrankedCheatedLines(scores, playerId),
];

/** Les classements de fin de partie. Une partie hors session n'a que le classement de toujours. */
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

/** Les trois premiers d'une session : ni la ligne du joueur plus loin ni les scores trichés des autres n'y sont ajoutés. */
export const rankPodium = (
  scores: GameScore[],
  { sessionId, playerId }: { sessionId: number; playerId: string },
): RankedScore[] => {
  const sessionScores = scores.filter((score) => score.sessionId === sessionId);

  return rankedLines(sessionScores, playerId).slice(0, PLACES_ON_PODIUM);
};

/** Ce qu'un classement montre d'une personne. `name` vaut `null` quand son compte ne donne aucun nom. */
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
    // readPeople lit chaque personne des lignes, mais le type d'une Map ne le dit pas : les valeurs par défaut ne servent pas.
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

/** Les lignes qui ont une place, vues par ce joueur : les parties trichées des autres n'en font pas partie. */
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

// Le tri garde l'ordre d'arrivée entre deux scores égaux : le premier fait reste devant.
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
