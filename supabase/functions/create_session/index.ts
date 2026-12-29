// ➜ deno-fn/users/get.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { isFriterieIdOrAbsent } from "../_shared/friterieId.ts";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
// 0) En-têtes CORS partagés
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};
Deno.serve(async (req)=>{
  // 1) Pré-vol CORS
  if (req.method === "OPTIONS") {
    return new Response("OK", {
      headers: corsHeaders
    });
  }
  // 2) Lecture et validation minimale du body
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
  // 3) Utilisateur issu du JWT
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
  // 4) Génération du code + insertion dans la table `session`
  const code = generateCode(6);
  const { data, error } = await supabase.from("session") // ou "sessions" selon votre table
  .insert({
    user_id: auth.user.id,
    iban: body.iban,
    beneficiary_name: body.beneficiary_name,
    is_paid_by_company: body.is_paid_by_company === true,
    friterie_id: body.friterie_id ?? null,
    code
  }).select().single(); // pour récupérer la ligne insérée
  // 5) Gestion des erreurs
  if (error) {
    // Exemple : collision sur un code UNIQUE
    return json({
      message: error.message
    }, 500);
  }
  if (!data) {
    return json({
      message: "Session not created"
    }, 500);
  }
  // join_session lit l'utilisateur dans le JWT : l'appel part avec celui de l'appelant
  await callerClient.functions.invoke("join_session", {
    body: {
      name: "Functions",
      code: data.code
    }
  });
  // 6) Réponse OK
  return json({
    data
  }, 200);
});
// ---- Utils ----
// Génère un code alphanumérique de `n` caractères (A-Z + 0-9)
function generateCode(n) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n))).map((v)=>chars[v % chars.length]).join("");
}
// Réponse JSON + CORS
function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders
    }
  });
}
