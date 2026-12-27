// ➜ deno-fn/command/set_done.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
/* ---------------- CORS commun ---------------- */ const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
Deno.serve(async (req)=>{
  /* Pré-vol CORS */ if (req.method === "OPTIONS") return new Response("OK", {
    headers: corsHeaders
  });
  /* 1) Lecture & validation du body ---------------------------- */ const body = await safeJson(req);
  if (!body?.user_id || !body?.code) {
    return json({
      message: "'user_id' and 'code' are required"
    }, 400);
  }
  /* 2) Client Supabase ---------------------------------------- */ const supabase = createSupabase(req);
  /* 3) Récupération de la session via le code ----------------- */ const { data: session, error: sErr } = await supabase.from("session").select("id, user_id").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  /* 5) Mise à jour de la commande (is_done = true) ------------ */ const { data: command, error: cErr } = await supabase.from("command") // ou "orders"
  .update({
    has_refund: true
  }).eq("session_id", session.id).eq("user_id", body.user_id).select().single();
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
function createSupabase(req) {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    global: {
      headers: {
        Authorization: req.headers.get("Authorization") ?? ""
      }
    }
  });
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
