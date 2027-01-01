// Same id as in src/config/friterie.ts: the friterie of sessions that have none.
const USUAL_FRITERIE_ID = "b5ce1d14-b4b4-493c-846b-eaab8a464240";

// Same limit as in src/config/oldSessionPayment.ts.
const OLD_SESSIONS_CREATED_BEFORE = new Date("2026-12-19T00:00:00+01:00");

export interface PastSession {
  id: number;
  user_id: string;
  friterie_id: string | null;
  is_ordered: boolean;
  is_paid_by_company: boolean;
  created_at: string;
}

export interface PastCommand {
  id: number;
  session_id: number;
  has_refund: boolean;
}

/** The order the person is preparing: its session, the friterie of that session and the person. */
export interface CurrentOrder {
  sessionId: number;
  friterieId: string;
  userId: string;
}

export const friterieIdOf = (session: { friterie_id: string | null }): string => session.friterie_id ?? USUAL_FRITERIE_ID;

/** The orders placed at this friterie, outside the current session, from newest to oldest. */
export function rankPlacedCommands(
  commands: PastCommand[],
  sessions: PastSession[],
  currentOrder: CurrentOrder,
): PastCommand[] {
  const sessionsById = new Map(sessions.map((session) => [session.id, session]));
  const createdAt = (command: PastCommand) => Date.parse(sessionsById.get(command.session_id)!.created_at);

  return commands
    .filter((command) => {
      const session = sessionsById.get(command.session_id);
      if (!session || session.id === currentOrder.sessionId) return false;

      return friterieIdOf(session) === currentOrder.friterieId && wasPlaced(command, session, currentOrder.userId);
    })
    .sort((first, second) => createdAt(second) - createdAt(first));
}

// An unpaid order only counts if the friterie received it anyway: its session was ordered, and that
// session belongs to the person, is paid by the company or dates from before pay-first.
function wasPlaced(command: PastCommand, session: PastSession, userId: string): boolean {
  if (command.has_refund) return true;
  if (!session.is_ordered) return false;

  const isOwnSession = session.user_id === userId;
  const isFromBeforePayFirst = new Date(session.created_at) < OLD_SESSIONS_CREATED_BEFORE;

  return isOwnSession || session.is_paid_by_company || isFromBeforePayFirst;
}
