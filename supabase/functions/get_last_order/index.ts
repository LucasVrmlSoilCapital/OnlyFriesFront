import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { readLastOrderItems } from "../_shared/lastOrderReads.ts";
import { friterieIdOf } from "../_shared/lastOrderRules.ts";

const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Rend les articles de la dernière commande passée par l'appelant à la friterie de la session. */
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
    .select("id, friterie_id")
    .eq("code", body.code)
    .single();
  if (sessionError || !session) return json({ message: "Session not found" }, 404);

  try {
    const currentOrder = { sessionId: session.id, friterieId: friterieIdOf(session), userId: requesterId };
    const items = await readLastOrderItems(supabase, currentOrder);

    return json({ items }, 200);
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
