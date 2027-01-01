import { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { scoreboardNameOf } from "./accountName.ts";
import { accountAccessoryIdsOf } from "./accountPicture.ts";
import { ScoreboardLine, GameScore, ShownPerson } from "./gameScoreRules.ts";

// The API returns no more rows than this per request.
const ROWS_PER_PAGE = 1000;

/** All the scores of finished games, in the order they were made. */
export async function readEndedScores(supabase: SupabaseClient): Promise<GameScore[]> {
  const scores: GameScore[] = [];

  for (let firstRow = 0; ; firstRow += ROWS_PER_PAGE) {
    const { data, error } = await supabase
      .from("game_score")
      .select("user_id, session_id, score, is_cheated")
      .not("ended_at", "is", null)
      .order("ended_at")
      .order("id")
      .range(firstRow, firstRow + ROWS_PER_PAGE - 1);
    if (error) throw new Error(error.message);

    const pageScores = data.map((row) => ({
      userId: row.user_id,
      sessionId: row.session_id,
      score: row.score,
      isCheated: row.is_cheated,
    }));
    scores.push(...pageScores);
    if (data.length < ROWS_PER_PAGE) return scores;
  }
}

/** The name and accessories of each person on the scoreboard. */
export async function readPeople(supabase: SupabaseClient, lines: ScoreboardLine[]): Promise<Map<string, ShownPerson>> {
  const userIds = [...new Set(lines.map((line) => line.userId))];
  const profiles = await Promise.all(userIds.map((userId) => supabase.auth.admin.getUserById(userId)));

  return new Map(
    profiles.map(({ data }, index) => {
      const name = data.user && scoreboardNameOf(data.user);
      const accessoryIds = accountAccessoryIdsOf(data.user?.user_metadata);

      return [userIds[index], { name, accessoryIds }];
    }),
  );
}
