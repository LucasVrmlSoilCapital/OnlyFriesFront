import { supabase } from "./supabase";
import { ScoreRefusedError } from "./scoreRefusedError";
import { ScoreLine, Scoreboards } from "../types/gameScore";

// end_game answers 422 for a score it refuses
const SCORE_REFUSED_STATUS = 422;

interface ReceivedScoreLine {
  rank: number | null;
  name: string | null;
  score: number;
  // Missing until the server's end_game and get_session_podium functions return it
  accessory_ids?: string[];
  is_me: boolean;
}

/**
 * Records the start of a game and returns the token of that game. Without a session code, the game belongs to no
 * session.
 */
export const requestGameToken = async (sessionCode?: string): Promise<string> => {
  const { data, error } = await supabase.functions.invoke("start_game", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error starting the game: ${error.message}`);
  }

  return data.token;
};

export const sendGameScore = async (game: { token: string; score: number; wave: number }): Promise<Scoreboards> => {
  const { data, error } = await supabase.functions.invoke("end_game", {
    body: game,
  });

  if (error?.context?.status === SCORE_REFUSED_STATUS) {
    throw new ScoreRefusedError();
  }

  if (error) {
    throw new Error(`Error ending the game: ${error.message}`);
  }

  return {
    session: data.session_top && data.session_top.map(toScoreLine),
    allTime: data.all_time_top.map(toScoreLine),
  };
};

/**
 * Returns the three best scores of a session
 */
export const getSessionPodium = async (sessionCode: string): Promise<ScoreLine[]> => {
  const { data, error } = await supabase.functions.invoke("get_session_podium", {
    body: { code: sessionCode },
  });

  if (error) {
    throw new Error(`Error reading the podium: ${error.message}`);
  }

  return data.podium.map(toScoreLine);
};

/**
 * Returns the all-time scoreboard with every person
 */
export const getFullScoreboard = async (): Promise<ScoreLine[]> => {
  const { data, error } = await supabase.functions.invoke("get_full_scoreboard");

  if (error) {
    throw new Error(`Error reading the full scoreboard: ${error.message}`);
  }

  return data.scoreboard.map(toScoreLine);
};

const toScoreLine = ({ rank, name, accessory_ids, score, is_me }: ReceivedScoreLine): ScoreLine => ({
  rank,
  name,
  accessoryIds: accessory_ids ?? [],
  score,
  isMe: is_me,
});
