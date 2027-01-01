import { supabase } from "./supabase";
import { ScoreRefusedError } from "./scoreRefusedError";
import { ScoreLine, Scoreboards } from "../types/gameScore";

// end_game répond 422 pour un score qu'il refuse
const SCORE_REFUSED_STATUS = 422;

interface ReceivedScoreLine {
  rank: number | null;
  name: string | null;
  score: number;
  // Absent tant que les fonctions end_game et get_session_podium du serveur ne le donnent pas
  accessory_ids?: string[];
  is_me: boolean;
}

/**
 * Note le début d'une partie et rend le jeton de cette partie. Sans code de session, la partie n'appartient à aucune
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

/**
 * Enregistre le score d'une partie commencée et rend les classements
 */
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
 * Rend les trois meilleurs scores d'une session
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
 * Rend le classement de toujours avec chaque personne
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
