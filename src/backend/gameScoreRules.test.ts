import {
  checkEndOfGame,
  isInSession,
  rankScoreboards,
  rankFullScoreboard,
  rankPodium,
  rankScores,
  readSessionOfNewGame,
  withPeople,
} from "../../supabase/functions/_shared/gameScoreRules";

const STARTED_AT = Date.parse("2027-01-08T11:00:00Z");
const secondsAfterStart = (seconds: number) => STARTED_AT + seconds * 1000;

const runningGame = { userId: "ada", startedAtMs: STARTED_AT, isEnded: false };
const endOfGame = { userId: "ada", score: 500, wave: 4, nowMs: secondsAfterStart(60) };

const refusalOf = (...end: Parameters<typeof checkEndOfGame>) => checkEndOfGame(...end).refusal;

const storedScoreOf = (...end: Parameters<typeof checkEndOfGame>) => {
  const verdict = checkEndOfGame(...end);

  return verdict.refusal === null ? { score: verdict.score, isCheated: verdict.isCheated } : null;
};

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

  test("a score above 25 points per second of the game is cheated, a score at 25 is honest", () => {
    const tenSeconds = { ...endOfGame, nowMs: secondsAfterStart(10) };

    expect(storedScoreOf(runningGame, { ...tenSeconds, score: 250 })).toEqual({ score: 250, isCheated: false });
    expect(storedScoreOf(runningGame, { ...tenSeconds, score: 255 })).toEqual({ score: 255, isCheated: true });
  });

  test("an honest game of one hour at 16 points per second is not cheated", () => {
    const oneHourLater = { ...endOfGame, nowMs: secondsAfterStart(3600) };

    expect(storedScoreOf(runningGame, { ...oneHourLater, score: 57_600 })).toEqual({ score: 57_600, isCheated: false });
  });

  test("a game left open for more than two hours counts for two hours", () => {
    const tenHoursLater = { ...endOfGame, nowMs: secondsAfterStart(36_000) };

    expect(storedScoreOf(runningGame, { ...tenHoursLater, score: 180_000 })).toEqual({ score: 180_000, isCheated: false });
    expect(storedScoreOf(runningGame, { ...tenHoursLater, score: 180_005 })).toEqual({ score: 180_005, isCheated: true });
  });

  test("a score that is not a multiple of 5 is cheated", () => {
    expect(storedScoreOf(runningGame, { ...endOfGame, score: 501 })).toEqual({ score: 501, isCheated: true });
  });

  test("a cheated score too large for the database is stored as the largest it holds", () => {
    const largestStorableScore = 2_147_483_647;

    expect(storedScoreOf(runningGame, { ...endOfGame, score: 99_999_999_999 })).toEqual({
      score: largestStorableScore,
      isCheated: true,
    });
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
      { userId: "ada", score: 100, isCheated: false },
      { userId: "grace", score: 300, isCheated: false },
      { userId: "ada", score: 500, isCheated: false },
    ];

    expect(rankScores(scores, "grace")).toEqual([
      { userId: "ada", score: 500, rank: 1, isMe: false },
      { userId: "grace", score: 300, rank: 2, isMe: true },
    ]);
  });

  test("only the five best show, then the player's own line when it is further down", () => {
    const scores = ["a", "b", "c", "d", "e", "f", "me"].map((userId, index) => ({ userId, score: 700 - index * 100, isCheated: false }));

    const lines = rankScores(scores, "me");

    expect(lines.map((line) => line.userId)).toEqual(["a", "b", "c", "d", "e", "me"]);
    expect(lines[5]).toEqual({ userId: "me", score: 100, rank: 7, isMe: true });
  });

  test("between two equal scores, the one made first ranks higher", () => {
    const scoresInTheOrderTheyWereMade = [
      { userId: "grace", score: 300, isCheated: false },
      { userId: "ada", score: 300, isCheated: false },
    ];

    expect(rankScores(scoresInTheOrderTheyWereMade, "ada").map((line) => line.userId)).toEqual(["grace", "ada"]);
  });
});

describe("the podium of a session", () => {
  test("only the three best persons of the session show, each with their best score in it", () => {
    const scores = [
      { userId: "ada", sessionId: 7, score: 500, isCheated: false },
      { userId: "ada", sessionId: 7, score: 900, isCheated: false },
      { userId: "grace", sessionId: 7, score: 700, isCheated: false },
      { userId: "grace", sessionId: 8, score: 2000, isCheated: false },
      { userId: "linus", sessionId: 8, score: 5000, isCheated: false },
      { userId: "alan", sessionId: 7, score: 600, isCheated: false },
      { userId: "me", sessionId: 7, score: 100, isCheated: false },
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
    { userId: "ada", sessionId: 7, score: 500, isCheated: false },
    { userId: "grace", sessionId: 8, score: 900, isCheated: false },
    { userId: "linus", sessionId: null, score: 700, isCheated: false },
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

describe("a cheated game", () => {
  const scores = [
    { userId: "ada", sessionId: 7, score: 500, isCheated: false },
    { userId: "grace", sessionId: 7, score: 700, isCheated: false },
    { userId: "linus", sessionId: 7, score: 300, isCheated: false },
    { userId: "ada", sessionId: 7, score: 9000, isCheated: true },
  ];

  test("takes no rank for another person, and shows after the ranked lines", () => {
    expect(rankScores(scores, "linus")).toEqual([
      { userId: "grace", score: 700, rank: 1, isMe: false },
      { userId: "ada", score: 500, rank: 2, isMe: false },
      { userId: "linus", score: 300, rank: 3, isMe: true },
      { userId: "ada", score: 9000, rank: null, isMe: false },
    ]);
  });

  test("shows one line per person, their highest cheated score", () => {
    const twoCheatedGames = [
      { userId: "ada", sessionId: 7, score: 4000, isCheated: true },
      { userId: "ada", sessionId: 7, score: 9000, isCheated: true },
    ];

    expect(rankScores(twoCheatedGames, "linus")).toEqual([{ userId: "ada", score: 9000, rank: null, isMe: false }]);
  });

  test("does not show to another person on the podium of the session, even with places left", () => {
    const oneHonestAndOneCheatedGame = [
      { userId: "grace", sessionId: 7, score: 700, isCheated: false },
      { userId: "ada", sessionId: 7, score: 9000, isCheated: true },
    ];

    expect(rankPodium(oneHonestAndOneCheatedGame, { sessionId: 7, playerId: "linus" })).toEqual([
      { userId: "grace", score: 700, rank: 1, isMe: false },
    ]);
  });

  test("takes its place on the podium of the session for its own player", () => {
    expect(rankPodium(scores, { sessionId: 7, playerId: "ada" })[0]).toEqual({ userId: "ada", score: 9000, rank: 1, isMe: true });
  });

  test("ranks for its own player as if it were honest", () => {
    expect(rankScores(scores, "ada")).toEqual([
      { userId: "ada", score: 9000, rank: 1, isMe: true },
      { userId: "grace", score: 700, rank: 2, isMe: false },
      { userId: "linus", score: 300, rank: 3, isMe: false },
    ]);
  });
});

describe("the full scoreboard", () => {
  const eightPlayersWithOneCheatedGame = [
    { userId: "ada", score: 800, isCheated: false },
    { userId: "grace", score: 700, isCheated: false },
    { userId: "linus", score: 600, isCheated: false },
    { userId: "alan", score: 500, isCheated: false },
    { userId: "barbara", score: 400, isCheated: false },
    { userId: "edsger", score: 300, isCheated: false },
    { userId: "donald", score: 200, isCheated: false },
    { userId: "tony", score: 100, isCheated: false },
    { userId: "tony", score: 9000, isCheated: true },
  ];

  const rankedNamesOf = (lines: ReturnType<typeof rankFullScoreboard>) =>
    lines.filter((line) => line.rank !== null).map((line) => `${line.rank}. ${line.userId} ${line.score}`);

  test("ranks every person with their best score, past the fifth", () => {
    const lines = rankFullScoreboard(eightPlayersWithOneCheatedGame, "ada");

    expect(rankedNamesOf(lines)).toEqual([
      "1. ada 800",
      "2. grace 700",
      "3. linus 600",
      "4. alan 500",
      "5. barbara 400",
      "6. edsger 300",
      "7. donald 200",
      "8. tony 100",
    ]);
  });

  test("puts a cheated game last, with no rank, for another person", () => {
    const lines = rankFullScoreboard(eightPlayersWithOneCheatedGame, "ada");

    expect(lines).toHaveLength(9);
    expect(lines[8]).toEqual({ userId: "tony", score: 9000, rank: null, isMe: false });
  });

  test("ranks a cheated game for its own player", () => {
    const lines = rankFullScoreboard(eightPlayersWithOneCheatedGame, "tony");

    expect(lines).toHaveLength(8);
    expect(lines[0]).toEqual({ userId: "tony", score: 9000, rank: 1, isMe: true });
  });
});

describe("the lines a scoreboard gives", () => {
  test("each line comes with the name and the accessories of its person", () => {
    const lines = [
      { userId: "ada", score: 900, rank: 1, isMe: false },
      { userId: "grace", score: 700, rank: 2, isMe: true },
    ];
    const people = new Map([
      ["ada", { name: "Ada Lovelace", accessoryIds: ["crown"] }],
      ["grace", { name: null, accessoryIds: [] }],
    ]);

    expect(withPeople(lines, people)).toEqual([
      { rank: 1, score: 900, name: "Ada Lovelace", accessory_ids: ["crown"], is_me: false },
      { rank: 2, score: 700, name: null, accessory_ids: [], is_me: true },
    ]);
  });
});
