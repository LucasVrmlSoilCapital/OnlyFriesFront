import { useRef, useState } from "react";
import { requestGameToken, sendGameScore } from "../api/gameScores";
import { ScoreRefusedError } from "../api/scoreRefusedError";
import { Scoreboards } from "../types/gameScore";

export type ScoreboardState =
  | { status: "sending" }
  | { status: "shown"; scoreboards: Scoreboards }
  | { status: "refused" }
  | { status: "unavailable" };

interface GameScoreboard {
  scoreboard: ScoreboardState;
  startScoredGame: () => void;
  sendScore: (score: number, wave: number) => Promise<void>;
}

/** Announces the game to the server, then sends it the score. The game never waits for the answer. */
export const useGameScoreboard = (sessionCode?: string): GameScoreboard => {
  const [scoreboard, setScoreboard] = useState<ScoreboardState>({ status: "sending" });
  const latestToken = useRef(Promise.resolve(""));

  const startScoredGame = () => {
    latestToken.current = requestGameToken(sessionCode);
    // A failed start is only reported at the end of the game, when the score is sent.
    latestToken.current.catch(() => {});
    setScoreboard({ status: "sending" });
  };

  const sendScore = async (score: number, wave: number) => {
    const token = latestToken.current;
    const answer = await submitScore(token, { score, wave });

    // The person may have played again before the answer: this answer no longer concerns the screen.
    if (token === latestToken.current) {
      setScoreboard(answer);
    }
  };

  return { scoreboard, startScoredGame, sendScore };
};

const submitScore = async (
  token: Promise<string>,
  result: { score: number; wave: number },
): Promise<ScoreboardState> => {
  try {
    const scoreboards = await sendGameScore({ token: await token, ...result });

    return { status: "shown", scoreboards };
  } catch (error) {
    return { status: error instanceof ScoreRefusedError ? "refused" : "unavailable" };
  }
};
