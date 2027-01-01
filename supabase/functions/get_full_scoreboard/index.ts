import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { rankFullScoreboard, withPeople } from "../_shared/gameScoreRules.ts";
import { readEndedScores, readPeople } from "../_shared/gameScoreReads.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Rend le classement de toujours avec chaque personne. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("OK", { headers: corsHeaders });

  const { data: auth, error: authError } = await createCallerClient(req).auth.getUser();
  if (authError || !auth.user) return json({ message: "Unauthorized" }, 401);
  const requesterId = auth.user.id;

  const supabase = createAdminClient();
  try {
    const scores = await readEndedScores(supabase);
    const lines = rankFullScoreboard(scores, requesterId);
    const people = await readPeople(supabase, lines);

    return json({ scoreboard: withPeople(lines, people) }, 200);
  } catch (error) {
    return json({ message: (error as Error).message }, 500);
  }
});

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
