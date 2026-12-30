import { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { scoreboardNameOf } from "./accountName.ts";
import { RankedScore, GameScore } from "./gameScoreRules.ts";

// L'API ne rend pas plus de lignes que cela par requête.
const ROWS_PER_PAGE = 1000;

/** Tous les scores des parties finies, dans l'ordre où ils ont été faits. */
export async function readEndedScores(supabase: SupabaseClient): Promise<GameScore[]> {
  const scores: GameScore[] = [];

  for (let firstRow = 0; ; firstRow += ROWS_PER_PAGE) {
    const { data, error } = await supabase
      .from("game_score")
      .select("user_id, session_id, score")
      .not("ended_at", "is", null)
      .order("ended_at")
      .order("id")
      .range(firstRow, firstRow + ROWS_PER_PAGE - 1);
    if (error) throw new Error(error.message);

    const pageScores = data.map((row) => ({ userId: row.user_id, sessionId: row.session_id, score: row.score }));
    scores.push(...pageScores);
    if (data.length < ROWS_PER_PAGE) return scores;
  }
}

/** Le nom de chaque personne au classement, `null` quand son compte n'en donne aucun. */
export async function readNames(supabase: SupabaseClient, lines: RankedScore[]): Promise<Map<string, string | null>> {
  const userIds = [...new Set(lines.map((line) => line.userId))];
  const profiles = await Promise.all(userIds.map((userId) => supabase.auth.admin.getUserById(userId)));

  return new Map(
    profiles.map(({ data }, index) => {
      const name = data.user && scoreboardNameOf(data.user);

      return [userIds[index], name];
    }),
  );
}

interface NamedScoreLine {
  rank: number;
  score: number;
  name: string | null;
  is_me: boolean;
}

export function withNames(lines: RankedScore[], names: Map<string, string | null>): NamedScoreLine[] {
  return lines.map(({ userId, rank, score, isMe }) => ({ rank, score, name: names.get(userId) ?? null, is_me: isMe }));
}
