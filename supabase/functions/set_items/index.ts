// ➜ deno-fn/item/set_items.ts
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const publishableKey = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")!)["default"];
const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];
/* ---------- CORS ---------- */ const DEFAULT_ALLOWED_HEADERS = "authorization, x-client-info, apikey, content-type";
function buildCorsHeaders(req) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": req.headers.get("Access-Control-Request-Headers") ?? DEFAULT_ALLOWED_HEADERS
  };
}
/* ---------- Helpers ---------- */ async function safeJson(req) {
  try {
    return await req.json();
  } catch  {
    return null;
  }
}
function respond(req, payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...buildCorsHeaders(req)
    }
  });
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
/* ---------- Handler ---------- */ Deno.serve(async (req)=>{
  /* Pré-vol CORS --------------------------------------------------------- */ if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(req)
    });
  }
  try {
    /* 1) Body validation ------------------------------------------------- */ const body = await safeJson(req);
    if (!body?.code || !Array.isArray(body.items) || body.items.length === 0) {
      return respond(req, {
        message: "'code' and non-empty 'items' are required"
      }, 400);
    }
    /* Utilisateur issu du JWT */ const { data: auth, error: authErr } = await createCallerClient(req).auth.getUser();
    if (authErr || !auth.user) return respond(req, {
      message: "Unauthorized"
    }, 401);
    const requesterId = auth.user.id;
    /* 2) Supabase -------------------------------------------------------- */ const supabase = createAdminClient();
    /* 3) Session --------------------------------------------------------- */ const { data: session, error: sErr } = await supabase.from("session").select("id, is_closed, is_ordered").eq("code", body.code).single();
    if (sErr || !session) return respond(req, {
      message: "Invalid code"
    }, 404);
    // Le front reconnaît ce refus à son statut 423
    if (session.is_closed || session.is_ordered) {
      return respond(req, {
        message: "The session is closed"
      }, 423);
    }
    /* 4) Commande -------------------------------------------------------- */ const { data: command, error: cErr } = await supabase.from("command").select("id, has_refund").eq("session_id", session.id).eq("user_id", requesterId).single();
    if (cErr || !command) {
      return respond(req, {
        message: "Command not found"
      }, 404);
    }
    // Le front reconnaît ce refus à son statut 409
    if (command.has_refund) {
      return respond(req, {
        message: "A paid order cannot change"
      }, 409);
    }
    /* 5) Reset items & extras ------------------------------------------- */ const { data: oldIds } = await supabase.from("item").select("id").eq("command_id", command.id);
    if (oldIds && oldIds.length) {
      await supabase.from("item_extra").delete().in("item_id", oldIds.map((x)=>x.id));
    }
    await supabase.from("item").delete().eq("command_id", command.id);
    /* 6) Insert items ---------------------------------------------------- */ const itemRows = body.items.map((it)=>({
        command_id: command.id,
        uuid_fritzy: String(it.uuid_fritzy),
        price: Number(it.price),
        number: Number(it.number),
        name: String(it.name),
        comment: String(it.comment ?? "")
      }));
    const { data: insertedItems, error: iErr } = await supabase.from("item").insert(itemRows).select();
    if (iErr) return respond(req, {
      message: iErr.message
    }, 500);
    /* 7) Extras ---------------------------------------------------------- */ const extrasRows = [];
    insertedItems.forEach((row, idx)=>{
      const src = body.items[idx];
      (src.extras ?? []).forEach((ex)=>{
        extrasRows.push({
          item_id: row.id,
          group_uuid: ex.group_uuid,
          group_name: ex.group_name,
          option_uuid: ex.option_uuid,
          selection_id: Number(ex.selection_id),
          choice_name: ex.choice_name,
          qty: Number(ex.qty ?? 1),
          price_unit: Number(ex.price_unit ?? 0),
          price_total: Number(ex.price_unit ?? 0) * Number(ex.qty ?? 1)
        });
      });
    });
    if (extrasRows.length) {
      const { error: eErr } = await supabase.from("item_extra").insert(extrasRows);
      if (eErr) return respond(req, {
        message: eErr.message
      }, 500);
    }
    /* 8) Command done ---------------------------------------------------- */ const { error: updErr } = await supabase.from("command").update({
      is_done: true
    }).eq("id", command.id);
    if (updErr) return respond(req, {
      message: updErr.message
    }, 500);
    /* 9) Read back items ------------------------------------------------- */ const { data: finalItems, error: rErr } = await supabase.from("item").select("id, uuid_fritzy, price, number, price_total").eq("command_id", command.id);
    if (rErr) return respond(req, {
      message: rErr.message
    }, 500);
    /* 10) Success -------------------------------------------------------- */ return respond(req, {
      data: {
        items: finalItems,
        extras: extrasRows
      }
    }, 201);
  } catch (err) {
    console.error(err);
    return respond(req, {
      message: "Unexpected server error"
    }, 500);
  }
});
