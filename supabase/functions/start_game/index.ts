import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { readSessionOfNewGame } from "../_shared/gameScoreRules.ts";
import { readMemberSession } from "../_shared/memberSession.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Records the start of a game and returns the token to present with its score. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("OK", { headers: corsHeaders });

  const body = await safeJson(req);

  const { data: auth, error: authError } = await createCallerClient(req).auth.getUser();
  if (authError || !auth.user) return json({ message: "Unauthorized" }, 401);
  const requesterId = auth.user.id;

  const supabase = createAdminClient();
  const session = await readSessionOfNewGame(body?.code, (code) => readMemberSession(supabase, code, requesterId));
  if ("refusal" in session) return json({ message: session.refusal.message }, session.refusal.status);

  // The function's time, as at the end of the game: the duration depends on one clock only.
  const { data: game, error: gameError } = await supabase
    .from("game_score")
    .insert({ user_id: requesterId, session_id: session.id, started_at: new Date().toISOString() })
    .select("id")
    .single();
  if (gameError) return json({ message: gameError.message }, 500);

  return json({ token: game.id }, 200);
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
