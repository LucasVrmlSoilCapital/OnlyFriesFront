import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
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
  if (!body?.code || typeof body.is_closed !== "boolean") {
    return json({
      message: "'code' and 'is_closed' are required"
    }, 400);
  }
  /* Utilisateur issu du JWT */ const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
  if (authErr || !auth.user) return json({
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  /* 2) Client Supabase ---------------------------------------- */ const supabase = createAdminClient();
  /* 3) Récupération de la session via le code ----------------- */ const { data: session, error: sErr } = await supabase.from("session").select("id, user_id, is_ordered").eq("code", body.code).single();
  if (sErr || !session) return json({
    message: "Invalid code"
  }, 404);
  /* 4) Vérification de propriété ------------------------------ */ if (session.user_id !== requesterId) return json({
    message: "Code not valid for this user"
  }, 403);
  /* 5) Une commande passée est définitive --------------------- */ if (!body.is_closed && session.is_ordered) return json({
    message: "An ordered session cannot reopen"
  }, 409);
  /* 6) Clôture ou réouverture --------------------------------- */ const { data: updatedSession, error: uErr } = await supabase.from("session").update({
    is_closed: body.is_closed
  }).eq("id", session.id).select().single();
  if (uErr) return json({
    message: uErr.message
  }, 500);
  /* 7) Succès -------------------------------------------------- */ return json({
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
