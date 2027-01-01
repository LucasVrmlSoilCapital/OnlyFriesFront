// ➜ deno-fn/users/get.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { isFriterieIdOrAbsent } from "../_shared/friterieId.ts";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
Deno.serve(async (req)=>{
  if (req.method === "OPTIONS") {
    return new Response("OK", {
      headers: corsHeaders
    });
  }
  let body;
  try {
    body = await req.json();
  } catch  {
    return json({
      message: "Invalid JSON body"
    }, 400);
  }
  if (!body?.iban) {
    return json({
      message: "'iban' is required"
    }, 400);
  }
  if (!isFriterieIdOrAbsent(body.friterie_id)) {
    return json({
      message: "'friterie_id' must be a UUID"
    }, 400);
  }
  const callerClient = createClient(Deno.env.get("SUPABASE_URL") ?? "", publishableKey, {
    global: {
      headers: {
        Authorization: req.headers.get("Authorization") ?? ""
      }
    }
  });
  const { data: auth, error: authErr } = await callerClient.auth.getUser();
  if (authErr || !auth.user) {
    return json({
      message: "Unauthorized"
    }, 401);
  }
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey);
  const code = generateCode(6);
  const { data, error } = await supabase.from("session")
  .insert({
    user_id: auth.user.id,
    iban: body.iban,
    beneficiary_name: body.beneficiary_name,
    is_paid_by_company: body.is_paid_by_company === true,
    friterie_id: body.friterie_id ?? null,
    code
  }).select().single();
  if (error) {
    // Example: collision on a UNIQUE code
    return json({
      message: error.message
    }, 500);
  }
  if (!data) {
    return json({
      message: "Session not created"
    }, 500);
  }
  // join_session reads the user from the JWT: the call is sent with the caller's JWT
  await callerClient.functions.invoke("join_session", {
    body: {
      name: "Functions",
      code: data.code
    }
  });
  return json({
    data
  }, 200);
});
// ---- Utils ----
function generateCode(n) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n))).map((v)=>chars[v % chars.length]).join("");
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
