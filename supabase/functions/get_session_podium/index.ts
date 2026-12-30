import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { rankPodium, withPeople } from "../_shared/gameScoreRules.ts";
import { readEndedScores, readPeople } from "../_shared/gameScoreReads.ts";
import { readMemberSession } from "../_shared/memberSession.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Rend les trois meilleurs scores d'une session, à montrer avant de jouer. */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("OK", { headers: corsHeaders });

  const body = await safeJson(req);
  if (!body?.code) return json({ message: "'code' is required" }, 400);

  const { data: auth, error: authError } = await createCallerClient(req).auth.getUser();
  if (authError || !auth.user) return json({ message: "Unauthorized" }, 401);
  const requesterId = auth.user.id;

  const supabase = createAdminClient();
  const session = await readMemberSession(supabase, body.code, requesterId);
  if ("refusal" in session) return json({ message: session.refusal.message }, session.refusal.status);

  try {
    const scores = await readEndedScores(supabase);
    const podium = rankPodium(scores, { sessionId: session.id, playerId: requesterId });
    const people = await readPeople(supabase, podium);

    return json({ podium: withPeople(podium, people) }, 200);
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
