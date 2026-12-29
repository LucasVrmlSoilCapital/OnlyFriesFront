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

/** Annonce la partie au serveur, puis lui envoie le score. Le jeu n'attend jamais la réponse. */
export const useGameScoreboard = (sessionCode?: string): GameScoreboard => {
  const [scoreboard, setScoreboard] = useState<ScoreboardState>({ status: "sending" });
  const latestToken = useRef(Promise.resolve(""));

  const startScoredGame = () => {
    latestToken.current = requestGameToken(sessionCode);
    // Un début qui échoue ne se dit qu'à la fin de la partie, à l'envoi du score.
    latestToken.current.catch(() => {});
    setScoreboard({ status: "sending" });
  };

  const sendScore = async (score: number, wave: number) => {
    const token = latestToken.current;
    const answer = await submitScore(token, { score, wave });

    // La personne a pu rejouer avant la réponse : cette réponse ne concerne plus l'écran.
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
