import { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { CurrentOrder, PastCommand, rankPlacedCommands } from "./lastOrderRules.ts";

export interface PastItem {
  uuid_fritzy: string;
  name: string;
  number: number;
  extras: { group_uuid: string; selection_id: number; choice_name: { fr?: string } }[];
}

/** The items of the last order the person placed at this friterie, without their prices. */
export async function readLastOrderItems(
  supabase: SupabaseClient,
  currentOrder: CurrentOrder,
): Promise<PastItem[]> {
  const commands = await readPlacedCommands(supabase, currentOrder);
  if (!commands.length) return [];

  const { data: items, error } = await supabase
    .from("item")
    .select("id, command_id, uuid_fritzy, name, number")
    .in("command_id", commands.map((command) => command.id))
    .order("id");
  if (error) throw new Error(error.message);

  // An order can have no item left: the previous one replaces it.
  const commandIdsWithItems = new Set(items.map((item) => item.command_id));
  const lastCommand = commands.find((command) => commandIdsWithItems.has(command.id));
  const lastItems = items.filter((item) => item.command_id === lastCommand?.id);
  if (!lastItems.length) return [];

  const { data: extras, error: extrasError } = await supabase
    .from("item_extra")
    .select("item_id, group_uuid, selection_id, choice_name")
    .in("item_id", lastItems.map((item) => item.id));
  if (extrasError) throw new Error(extrasError.message);

  return lastItems.map(({ id, uuid_fritzy, name, number }) => {
    const itemExtras = pickExtrasOfItem(extras, id);

    return { uuid_fritzy, name, number, extras: itemExtras };
  });
}

async function readPlacedCommands(
  supabase: SupabaseClient,
  currentOrder: CurrentOrder,
): Promise<PastCommand[]> {
  const { data: commands, error } = await supabase
    .from("command")
    .select("id, session_id, has_refund")
    .eq("user_id", currentOrder.userId);
  if (error) throw new Error(error.message);
  if (!commands.length) return [];

  const { data: sessions, error: sessionsError } = await supabase
    .from("session")
    .select("id, user_id, friterie_id, is_ordered, is_paid_by_company, created_at")
    .in("id", commands.map((command) => command.session_id));
  if (sessionsError) throw new Error(sessionsError.message);

  return rankPlacedCommands(commands, sessions, currentOrder);
}

function pickExtrasOfItem(extras: (PastItem["extras"][number] & { item_id: number })[], itemId: number): PastItem["extras"] {
  const itemExtras = extras.filter((extra) => extra.item_id === itemId);

  return itemExtras.map(({ group_uuid, selection_id, choice_name }) => ({ group_uuid, selection_id, choice_name }));
}
