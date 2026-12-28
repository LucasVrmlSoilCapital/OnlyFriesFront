// ➜ deno-fn/command/set_done.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
/* ---------------- CORS commun ---------------- */ const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
// Une session d'avant pay-first se paie encore après la commande. Même limite que src/config/oldSessionPayment.ts.
const OLD_SESSIONS_CREATED_BEFORE = new Date("2026-12-19T00:00:00+01:00");
Deno.serve(async (req)=>{
  /* Pré-vol CORS */ if (req.method === "OPTIONS") return new Response("OK", {
    headers: corsHeaders
  });
  /* 1) Lecture & validation du body ---------------------------- */ const body = await safeJson(req);
  if (!body?.code) {
    return json({
      message: "'code' is required"
    }, 400);
  }
  /* Utilisateur issu du JWT */ const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
  if (authErr || !auth.user) return json({
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  /* 2) Client Supabase ---------------------------------------- */ const supabase = createAdminClient();
  /* 3) Récupération de la session via le code ----------------- */ const { data: session, error: sErr } = await supabase.from("session").select("id, user_id, created_at, is_closed, is_ordered").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  /* 4) Session clôturée ou commandée -------------------------- */ const isSessionFromBeforePayFirst = new Date(session.created_at) < OLD_SESSIONS_CREATED_BEFORE;
  const keepsPaymentAfterOrder = isSessionFromBeforePayFirst && session.is_ordered;
  // Le front reconnaît ce refus à son statut 423
  if ((session.is_closed || session.is_ordered) && !keepsPaymentAfterOrder) return json({
    message: "The session is closed"
  }, 423);
  /* 5) Mise à jour de la commande (is_done = true) ------------ */ const { data: command, error: cErr } = await supabase.from("command") // ou "orders"
  .update({
    has_refund: true
  }).eq("session_id", session.id).eq("user_id", requesterId).select().single();
  if (cErr) return json({
    message: cErr.message
  }, 500);
  if (!command) return json({
    message: "Command not found"
  }, 404);
  /* 6) Succès -------------------------------------------------- */ return json({
    data: command
  }, 200);
});
/* ---------------- Helpers ---------------- */ async function safeJson(req) {
  try {
    return await req.json();
  } catch  {
    return null;
  }
}
function createCallerClient(req) {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", publishableKey, {
    global: {
      headers: {
        Authorization: req.headers.get("Authorization") ?? ""
      }
    }
  });
}
function createAdminClient() {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey);
}
function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders
    }
  });
}
