// deno-fn/session/get_session.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { accountNameOf } from "../_shared/accountName.ts";
import { accountAccessoryIdsOf } from "../_shared/accountPicture.ts";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
/* ---------- Helpers génériques ----------------------------------- */ const STD_ALLOWED = "authorization, x-client-info, apikey, content-type";
const cors = (req)=>({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") ?? STD_ALLOWED
  });
const json = (req, payload, status = 200)=>new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...cors(req)
    }
  });
const safeJson = async (req)=>{
  try {
    return await req.json();
  } catch  {
    return null;
  }
};
const callerClient = (req)=>createClient(Deno.env.get("SUPABASE_URL"), publishableKey, {
    global: {
      headers: {
        Authorization: req.headers.get("Authorization") ?? ""
      }
    }
  });
const adminClient = ()=>createClient(Deno.env.get("SUPABASE_URL"), secretKey);
/* ---------- Endpoint --------------------------------------------- */ Deno.serve(async (req)=>{
  /* Pré-vol CORS */ if (req.method === "OPTIONS") return new Response(null, {
    status: 204,
    headers: cors(req)
  });
  /* 1) Lecture & validation du body -------------------------------- */ const body = await safeJson(req);
  if (!body?.code) {
    return json(req, {
      message: "'code' is required"
    }, 400);
  }
  /* Utilisateur issu du JWT */ const { data: auth, error: authErr } = await callerClient(req).auth.getUser();
  if (authErr || !auth.user) return json(req, {
    message: "Unauthorized"
  }, 401);
  const requesterId = auth.user.id;
  const admin = adminClient();
  /* 2) Récupération de la session ---------------------------------- */ const { data: session, error: sErr } = await admin.from("session").select("id, code, created_at, is_closed, is_ordered, is_paid_by_company, friterie_id, iban, beneficiary_name, user_id, slack_user_id").eq("code", body.code).single();
  if (sErr || !session) return json(req, {
    message: "Session not found"
  }, 404);
  const isOwner = session.user_id === requesterId;
  /* 3) Chargement commandes ---------------------------------------- */ let { data: commands, error: cErr } = await admin.from("command").select("id, user_id, has_refund").eq("session_id", session.id);
  if (cErr) return json(req, {
    message: cErr.message
  }, 500);
  if (!isOwner) commands = commands?.filter((c)=>c.user_id === requesterId);
  /* 4) Items -------------------------------------------------------- */ const cmdIds = (commands ?? []).map((c)=>c.id);
  const { data: items, error: iErr } = await admin.from("item").select("id, command_id, uuid_fritzy, name, price, number, comment, price_total").in("command_id", cmdIds.length ? cmdIds : [
    -1
  ]);
  if (iErr) return json(req, {
    message: iErr.message
  }, 500);
  /* 5) Extras ------------------------------------------------------- */ const itemIds = (items ?? []).map((it)=>it.id);
  const { data: extras, error: eErr } = await admin.from("item_extra").select("item_id, group_uuid, group_name, option_uuid, selection_id, choice_name, qty, price_unit, price_total").in("item_id", itemIds.length ? itemIds : [
    -1
  ]);
  if (eErr) return json(req, {
    message: eErr.message
  }, 500);
  /* 6) Indexation extras → items ----------------------------------- */ const extrasByItem = {};
  (extras ?? []).forEach((ex)=>{
    (extrasByItem[ex.item_id] ??= []).push({
      group_uuid: ex.group_uuid,
      group_name: ex.group_name,
      option_uuid: ex.option_uuid,
      selection_id: ex.selection_id,
      choice_name: ex.choice_name,
      qty: ex.qty,
      price_unit: ex.price_unit,
      price_total: ex.price_total
    });
  });
  const itemsByCmd = {};
  (items ?? []).forEach((it)=>{
    (itemsByCmd[it.command_id] ??= []).push({
      ...it,
      extras: extrasByItem[it.id] ?? []
    });
  });
  /* 7) Profils Auth ------------------------------------------------- */ const uniqueUserIds = [
    ...new Set((commands ?? []).map((c)=>c.user_id)),
    session.user_id
  ];
  const profiles = await Promise.all(uniqueUserIds.map((uid)=>admin.auth.admin.getUserById(uid)));
  const profileById = {};
  profiles.forEach(({ data })=>{
    const u = data.user;
    if (!u) return;
    profileById[u.id] = {
      email: u.email ?? null,
      name: accountNameOf(u.user_metadata),
      accessoryIds: accountAccessoryIdsOf(u.user_metadata)
    };
  });
  /* 8) Builders ----------------------------------------------------- */ const buildCmdObj = (cmd)=>({
      user_id: cmd.user_id,
      user_email: profileById[cmd.user_id]?.email ?? null,
      user_name: profileById[cmd.user_id]?.name ?? null,
      user_accessory_ids: profileById[cmd.user_id]?.accessoryIds ?? [],
      has_refund: cmd.has_refund,
      items: itemsByCmd[cmd.id] ?? []
    });
  const requesterCommand = commands?.find((c)=>c.user_id === requesterId);
  const userCommand = requesterCommand ? buildCmdObj(requesterCommand) : null;
  const usersCommand = isOwner ? commands.map(buildCmdObj) : [];
  /* 9) Infos owner -------------------------------------------------- */ const ownerProfile = profileById[session.user_id] ?? {
    email: null,
    name: session.slack_user_id ?? null
  };
  /* 10) Réponse ----------------------------------------------------- */ return json(req, {
    session: {
      code: session.code,
      created_at: session.created_at,
      is_closed: session.is_closed,
      is_ordered: session.is_ordered,
      is_paid_by_company: session.is_paid_by_company,
      friterie_id: session.friterie_id,
      owner_name: ownerProfile.name,
      owner_iban: session.iban,
      beneficiary_name: session.beneficiary_name,
      owner_email: ownerProfile.email,
      user_command: userCommand,
      users_command: usersCommand
    }
  });
});
