import {
  checkEndOfGame,
  HIGHEST_POINTS_PER_SECOND,
  isInSession,
  rankScoreboards,
  rankPodium,
  rankScores,
  readSessionOfNewGame,
  scoreboardNameOf,
} from "../../supabase/functions/_shared/gameScoreRules";
import { highestPointsPerSecond } from "../game";

const STARTED_AT = Date.parse("2027-01-08T11:00:00Z");
const secondsAfterStart = (seconds: number) => STARTED_AT + seconds * 1000;

const runningGame = { userId: "ada", startedAtMs: STARTED_AT, isEnded: false };
const endOfGame = { userId: "ada", score: 500, wave: 4, nowMs: secondsAfterStart(60) };

const refusalOf = (...end: Parameters<typeof checkEndOfGame>) => checkEndOfGame(...end).refusal;

describe("the score limit of the backend", () => {
  test("the backend allows as many points per second as the rules of the game", () => {
    expect(HIGHEST_POINTS_PER_SECOND).toBe(highestPointsPerSecond());
  });
});

describe("the end of a game", () => {
  test("a plausible score of the player's own running game is accepted", () => {
    expect(refusalOf(runningGame, endOfGame)).toBeNull();
  });

  test("a token that names no game is refused", () => {
    expect(refusalOf(null, endOfGame)).toBe("unknown_game");
  });

  test("a score for another person's game is refused", () => {
    expect(refusalOf(runningGame, { ...endOfGame, userId: "grace" })).toBe("other_player");
  });

  test("a token already used is refused", () => {
    expect(refusalOf({ ...runningGame, isEnded: true }, endOfGame)).toBe("already_ended");
  });

  test("a score higher than the elapsed time allows is refused", () => {
    const tenSeconds = { ...endOfGame, nowMs: secondsAfterStart(10) };

    expect(refusalOf(runningGame, { ...tenSeconds, score: 10 * HIGHEST_POINTS_PER_SECOND })).toBeNull();
    expect(refusalOf(runningGame, { ...tenSeconds, score: 10 * HIGHEST_POINTS_PER_SECOND + 1 })).toBe("score_too_high");
  });

  test("a game left open for hours counts for half an hour at most", () => {
    const tenHoursLater = { ...endOfGame, nowMs: secondsAfterStart(36_000) };
    const bestOfHalfAnHour = 1800 * HIGHEST_POINTS_PER_SECOND;

    expect(refusalOf(runningGame, { ...tenHoursLater, score: bestOfHalfAnHour + 1 })).toBe("score_too_high");
  });

  test("a score or a wave that is not a whole number from zero is refused", () => {
    expect(refusalOf(runningGame, { ...endOfGame, score: -10 })).toBe("invalid_score");
    expect(refusalOf(runningGame, { ...endOfGame, score: 1.5 })).toBe("invalid_score");
    expect(refusalOf(runningGame, { ...endOfGame, score: "500" })).toBe("invalid_score");
    expect(refusalOf(runningGame, { ...endOfGame, wave: undefined })).toBe("invalid_score");
  });
});

describe("who can play for a session", () => {
  test("the creator of the session and the people who joined it can, another person cannot", () => {
    expect(isInSession({ userId: "grace", ownerId: "grace", hasOrder: false })).toBe(true);
    expect(isInSession({ userId: "ada", ownerId: "grace", hasOrder: true })).toBe(true);
    expect(isInSession({ userId: "alan", ownerId: "grace", hasOrder: false })).toBe(false);
  });
});

describe("the session of a game being started", () => {
  const readSession = async (code: string) => ({ id: code === "OPEN01" ? 7 : 8 });

  test("a game started with a session code belongs to the session of that code", async () => {
    await expect(readSessionOfNewGame("OPEN01", readSession)).resolves.toEqual({ id: 7 });
  });

  test("a game started without a session code belongs to no session", async () => {
    await expect(readSessionOfNewGame(undefined, readSession)).resolves.toEqual({ id: null });
  });
});

describe("a scoreboard", () => {
  test("each person shows once, with their best score, the highest first", () => {
    const scores = [
      { userId: "ada", score: 100 },
      { userId: "grace", score: 300 },
      { userId: "ada", score: 500 },
    ];

    expect(rankScores(scores, "grace")).toEqual([
      { userId: "ada", score: 500, rank: 1, isMe: false },
      { userId: "grace", score: 300, rank: 2, isMe: true },
    ]);
  });

  test("only the five best show, then the player's own line when it is further down", () => {
    const scores = ["a", "b", "c", "d", "e", "f", "me"].map((userId, index) => ({ userId, score: 700 - index * 100 }));

    const lines = rankScores(scores, "me");

    expect(lines.map((line) => line.userId)).toEqual(["a", "b", "c", "d", "e", "me"]);
    expect(lines[5]).toEqual({ userId: "me", score: 100, rank: 7, isMe: true });
  });

  test("between two equal scores, the one made first ranks higher", () => {
    const scoresInTheOrderTheyWereMade = [
      { userId: "grace", score: 300 },
      { userId: "ada", score: 300 },
    ];

    expect(rankScores(scoresInTheOrderTheyWereMade, "ada").map((line) => line.userId)).toEqual(["grace", "ada"]);
  });
});

describe("the podium of a session", () => {
  test("only the three best persons of the session show, each with their best score in it", () => {
    const scores = [
      { userId: "ada", sessionId: 7, score: 500 },
      { userId: "ada", sessionId: 7, score: 900 },
      { userId: "grace", sessionId: 7, score: 700 },
      { userId: "grace", sessionId: 8, score: 2000 },
      { userId: "linus", sessionId: 8, score: 5000 },
      { userId: "alan", sessionId: 7, score: 600 },
      { userId: "me", sessionId: 7, score: 100 },
    ];

    expect(rankPodium(scores, { sessionId: 7, playerId: "me" })).toEqual([
      { userId: "ada", score: 900, rank: 1, isMe: false },
      { userId: "grace", score: 700, rank: 2, isMe: false },
      { userId: "alan", score: 600, rank: 3, isMe: false },
    ]);
  });
});

describe("the scoreboards at the end of a game", () => {
  const scores = [
    { userId: "ada", sessionId: 7, score: 500 },
    { userId: "grace", sessionId: 8, score: 900 },
    { userId: "linus", sessionId: null, score: 700 },
  ];

  test("a game of a session gets the scoreboard of that session and the all-time scoreboard", () => {
    const { sessionTop, allTimeTop } = rankScoreboards(scores, { sessionId: 7, playerId: "ada" });

    expect(sessionTop).toEqual([{ userId: "ada", score: 500, rank: 1, isMe: true }]);
    expect(allTimeTop.map((line) => line.userId)).toEqual(["grace", "linus", "ada"]);
  });

  test("a game with no session has no session scoreboard, and its score counts in the all-time scoreboard", () => {
    const { sessionTop, allTimeTop } = rankScoreboards(scores, { sessionId: null, playerId: "linus" });

    expect(sessionTop).toBeNull();
    expect(allTimeTop[1]).toEqual({ userId: "linus", score: 700, rank: 2, isMe: true });
  });
});

describe("the name on a scoreboard", () => {
  test("a person with no name shows as the part of their email before the @", () => {
    const person = { email: "ada.lovelace@example.com", user_metadata: {} };

    expect(scoreboardNameOf(person)).toBe("ada.lovelace");
  });

  test("a person with a name shows with it, not with their email", () => {
    const withFullName = { email: "ada@example.com", user_metadata: { full_name: "Ada Lovelace", name: "Ada L." } };
    const withNameOnly = { email: "grace@example.com", user_metadata: { name: "Grace Hopper" } };

    expect(scoreboardNameOf(withFullName)).toBe("Ada Lovelace");
    expect(scoreboardNameOf(withNameOnly)).toBe("Grace Hopper");
  });

  test("a person with neither name nor email has no name", () => {
    expect(scoreboardNameOf({ user_metadata: {} })).toBeNull();
  });
});
