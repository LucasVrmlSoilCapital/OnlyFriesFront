// ➜ deno-fn/session/get_debts.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
/* ---------------- CORS commun ---------------- */ const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
/* ---------------- Helpers génériques ---------------- */ async function safeJson(req) {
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
/* ---------------- Handler principal ---------------- */ Deno.serve(async (req)=>{
  /* Pré-vol CORS */ if (req.method === "OPTIONS") return new Response("OK", {
    headers: corsHeaders
  });
  /* 1) Lecture & validation du body */ const body = await safeJson(req);
  if (!body?.code) return json({
    message: "'code' is required"
  }, 400);
  /* 2) Utilisateur issu du JWT */ const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
  if (authErr || !auth.user) return json({
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  const supabase = createAdminClient();
  /* 3) Session via le code */ const { data: session, error: sErr } = await supabase.from("session").select("id, user_id").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  /* 4) Vérifier que le demandeur est bien le propriétaire */ if (session.user_id !== requesterId) return json({
    message: "Only the session owner can view debts"
  }, 403);
  /* 5) Récupération de toutes les commandes de la session */ const { data: commands, error: cErr } = await supabase.from("command") // ou "orders"
  .select("id, user_id").eq("session_id", session.id);
  if (cErr) return json({
    message: cErr.message
  }, 500);
  if (!commands?.length) return json({
    message: "No command for this session"
  }, 404);
  const commandIds = commands.map((cmd)=>cmd.id);
  /* 6) Récupération de tous les items liés */ const { data: items, error: iErr } = await supabase.from("item").select("command_id, price, number").in("command_id", commandIds);
  if (iErr) return json({
    message: iErr.message
  }, 500);
  if (!items?.length) return json({
    message: "No items for this session"
  }, 404);
  /* 7) Agrégation des montants par participant */ // 7.1 Map command_id -> user_id
  const cmdUser = {};
  commands.forEach((c)=>{
    cmdUser[c.id] = c.user_id;
  });
  // 7.2 Somme price*number par user_id (hors owner)
  const totals = {};
  items.forEach((it)=>{
    const uid = cmdUser[it.command_id];
    if (uid === session.user_id) return; // le propriétaire ne se facture pas
    const line = Number(it.price) * Number(it.number);
    totals[uid] = (totals[uid] ?? 0) + line;
  });
  /* 8) Format résultat */ const result = Object.entries(totals).map(([user_id, amount])=>({
      user_id,
      amount
    }));
  return json({
    data: result
  }, 200);
});
