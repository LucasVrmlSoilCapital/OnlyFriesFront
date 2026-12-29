import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { checkEndOfGame, PlayerScore, RankedScore, rankScores } from "../_shared/gameScoreRules.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Le front reconnaît un score refusé à ce statut, quel que soit le motif.
const REFUSED_STATUS = 422;

// L'API ne rend pas plus de lignes que cela par requête.
const ROWS_PER_PAGE = 1000;

/** Enregistre le score d'une partie commencée et rend les classements de la session et de toujours. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("OK", { headers: corsHeaders });

  const body = await safeJson(req);
  if (!body?.token) return json({ message: "'token' is required" }, 400);

  const { data: auth, error: authError } = await createCallerClient(req).auth.getUser();
  if (authError || !auth.user) return json({ message: "Unauthorized" }, 401);
  const requesterId = auth.user.id;

  const supabase = createAdminClient();
  const { data: game, error: gameError } = await supabase
    .from("game_score")
    .select("id, user_id, session_id, started_at, ended_at")
    .eq("id", body.token)
    .maybeSingle();
  if (gameError) return json({ message: gameError.message }, 500);

  const now = new Date();
  const startedGame = game && {
    id: game.id,
    sessionId: game.session_id,
    userId: game.user_id,
    startedAtMs: Date.parse(game.started_at),
    isEnded: game.ended_at !== null,
  };
  const endOfGame = { userId: requesterId, score: body.score, wave: body.wave, nowMs: now.getTime() };
  const verdict = checkEndOfGame(startedGame, endOfGame);
  if (verdict.refusal !== null) return json({ message: verdict.refusal }, REFUSED_STATUS);
  const playedGame = verdict.game;
  const durationSeconds = Math.round((now.getTime() - playedGame.startedAtMs) / 1000);

  // Deux envois simultanés du même jeton : seul le premier trouve la partie encore ouverte.
  const { data: ended, error: endError } = await supabase
    .from("game_score")
    .update({
      score: body.score,
      wave: body.wave,
      duration_seconds: durationSeconds,
      ended_at: now.toISOString(),
    })
    .eq("id", playedGame.id)
    .is("ended_at", null)
    .select("id");
  if (endError) return json({ message: endError.message }, 500);
  if (ended.length === 0) return json({ message: "already_ended" }, REFUSED_STATUS);

  try {
    const scores = await readEndedScores(supabase);
    const sessionScores = scores.filter((score) => score.sessionId === playedGame.sessionId);
    const sessionTop = rankScores(sessionScores, requesterId);
    const allTimeTop = rankScores(scores, requesterId);
    const names = await readNames(supabase, [...sessionTop, ...allTimeTop]);

    return json({ session_top: withNames(sessionTop, names), all_time_top: withNames(allTimeTop, names) }, 200);
  } catch (error) {
    return json({ message: (error as Error).message }, 500);
  }
});

async function safeJson(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

function createCallerClient(req: Request) {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", publishableKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function createAdminClient() {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey);
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

/** Tous les scores des parties finies, dans l'ordre où ils ont été faits. */
async function readEndedScores(supabase: SupabaseClient) {
  const scores: (PlayerScore & { sessionId: number })[] = [];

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

/** Le nom que l'application montre pour chaque personne : son nom, sinon son email. */
async function readNames(supabase: SupabaseClient, lines: RankedScore[]) {
  const userIds = [...new Set(lines.map((line) => line.userId))];
  const profiles = await Promise.all(userIds.map((userId) => supabase.auth.admin.getUserById(userId)));

  return new Map(
    profiles.map(({ data }, index) => {
      const user = data.user;
      const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || null;

      return [userIds[index], name];
    }),
  );
}

function withNames(lines: RankedScore[], names: Map<string, string | null>) {
  return lines.map(({ userId, rank, score, isMe }) => ({ rank, score, name: names.get(userId) ?? null, is_me: isMe }));
}
