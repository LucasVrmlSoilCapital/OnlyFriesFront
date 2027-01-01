import { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { isInSession } from "./gameScoreRules.ts";

/** The session of one of its members, or the response to give to someone who cannot play in it. */
export type MemberSession = { id: number } | { refusal: { status: 403 | 404 | 500; message: string } };

export async function readMemberSession(supabase: SupabaseClient, code: string, userId: string): Promise<MemberSession> {
  const { data: session, error: sessionError } = await supabase
    .from("session")
    .select("id, user_id")
    .eq("code", code)
    .single();
  if (sessionError || !session) return { refusal: { status: 404, message: "Session not found" } };

  const { data: orders, error: ordersError } = await supabase
    .from("command")
    .select("id")
    .eq("session_id", session.id)
    .eq("user_id", userId);
  if (ordersError) return { refusal: { status: 500, message: ordersError.message } };

  const membership = { userId, ownerId: session.user_id, hasOrder: orders.length > 0 };
  if (!isInSession(membership)) return { refusal: { status: 403, message: "Not a member of this session" } };

  return { id: session.id };
}
