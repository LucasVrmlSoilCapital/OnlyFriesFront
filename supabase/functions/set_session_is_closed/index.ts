import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
Deno.serve(async (req)=>{
  if (req.method === "OPTIONS") return new Response("OK", {
    headers: corsHeaders
  });
  const body = await safeJson(req);
  if (!body?.code || typeof body.is_closed !== "boolean") {
    return json({
      message: "'code' and 'is_closed' are required"
    }, 400);
  }
  const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
  if (authErr || !auth.user) return json({
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  const supabase = createAdminClient();
  const { data: session, error: sErr } = await supabase.from("session").select("id, user_id, is_ordered").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  if (session.user_id !== requesterId) return json({
    message: "Code not valid for this user"
  }, 403);
  /* An order already placed is final */ if (!body.is_closed && session.is_ordered) return json({
    message: "An ordered session cannot reopen"
  }, 409);
  const { data: updatedSession, error: uErr } = await supabase.from("session").update({
    is_closed: body.is_closed
  }).eq("id", session.id).select().single();
  if (uErr) return json({
    message: uErr.message
  }, 500);
  return json({
    data: updatedSession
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
