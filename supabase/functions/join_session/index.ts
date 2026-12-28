// ➜ deno-fn/order/create.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
/* ----- CORS ----- */ const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
Deno.serve(async (req)=>{
  if (req.method === "OPTIONS") return new Response("OK", {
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
  /* 3) Récupération de la session via le code ----------------- */ const { data: session, error: sErr } = await supabase.from("session").select("id, user_id").eq("code", body.code).single();
  if (sErr) return json({
    message: sErr.message
  }, 404);
  // if (session.user_id !== body.user_id) { // LUCA WTF
  //   return json({
  //     message: "Code not valid for this user"
  //   }, 403);
  // }
  /* 4) Création de la commande si elle n'existe pas ----------- */ // Deux appels simultanés de la même personne ne doivent pas échouer : la base ignore le doublon.
  const { error: upsertErr } = await supabase.from("command").upsert({
    user_id: requesterId,
    session_id: session.id,
    is_done: false
  }, {
    onConflict: "session_id,user_id",
    ignoreDuplicates: true
  });
  if (upsertErr) return json({
    message: upsertErr.message
  }, 500);
  /* 5) Lecture de la commande ---------------------------------- */ const { data: order, error: oErr } = await supabase.from("command").select("*").eq("session_id", session.id).eq("user_id", requesterId).single();
  if (oErr) return json({
    message: oErr.message
  }, 500);
  /* 6) Succès -------------------------------------------------- */ return json({
    data: order
  }, 200);
});
/* ----------------- Helpers ----------------------------------- */ async function safeJson(req) {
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
