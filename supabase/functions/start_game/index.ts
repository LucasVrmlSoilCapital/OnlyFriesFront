import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { isInSession } from "../_shared/gameScoreRules.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Note le début d'une partie et rend le jeton à présenter avec son score. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("OK", { headers: corsHeaders });

  const body = await safeJson(req);
  if (!body?.code) return json({ message: "'code' is required" }, 400);

  const { data: auth, error: authError } = await createCallerClient(req).auth.getUser();
  if (authError || !auth.user) return json({ message: "Unauthorized" }, 401);
  const requesterId = auth.user.id;

  const supabase = createAdminClient();
  const { data: session, error: sessionError } = await supabase
    .from("session")
    .select("id, user_id")
    .eq("code", body.code)
    .single();
  if (sessionError || !session) return json({ message: "Session not found" }, 404);

  const { data: orders, error: ordersError } = await supabase
    .from("command")
    .select("id")
    .eq("session_id", session.id)
    .eq("user_id", requesterId);
  if (ordersError) return json({ message: ordersError.message }, 500);

  const membership = { userId: requesterId, ownerId: session.user_id, hasOrder: orders.length > 0 };
  if (!isInSession(membership)) return json({ message: "Not a member of this session" }, 403);

  // L'heure de la fonction, comme à la fin de la partie : la durée ne dépend que d'une horloge.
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
