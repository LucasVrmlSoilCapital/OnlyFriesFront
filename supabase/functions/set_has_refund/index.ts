// ➜ deno-fn/command/set_done.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
// A session from before pay-first can still be paid after the order. Same limit as in src/config/oldSessionPayment.ts.
const OLD_SESSIONS_CREATED_BEFORE = new Date("2026-12-19T00:00:00+01:00");
Deno.serve(async (req)=>{
  if (req.method === "OPTIONS") return new Response("OK", {
    headers: corsHeaders
  });
  const body = await safeJson(req);
  if (!body?.code) {
    return json({
      message: "'code' is required"
    }, 400);
  }
  const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
  if (authErr || !auth.user) return json({
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  const supabase = createAdminClient();
  const { data: session, error: sErr } = await supabase.from("session").select("id, user_id, created_at, is_closed, is_ordered").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  const isSessionFromBeforePayFirst = new Date(session.created_at) < OLD_SESSIONS_CREATED_BEFORE;
  const keepsPaymentAfterOrder = isSessionFromBeforePayFirst && session.is_ordered;
  // The front recognizes this refusal by its status 423
  if ((session.is_closed || session.is_ordered) && !keepsPaymentAfterOrder) return json({
    message: "The session is closed"
  }, 423);
  const { data: command, error: cErr } = await supabase.from("command")
  .update({
    has_refund: true
  }).eq("session_id", session.id).eq("user_id", requesterId).select().single();
  if (cErr) return json({
    message: cErr.message
  }, 500);
  if (!command) return json({
    message: "Command not found"
  }, 404);
  return json({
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
