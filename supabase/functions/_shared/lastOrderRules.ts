// Même id que src/config/friterie.ts : la friterie des sessions qui n'en ont pas.
const USUAL_FRITERIE_ID = "b5ce1d14-b4b4-493c-846b-eaab8a464240";

// Même limite que src/config/oldSessionPayment.ts.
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

/** La commande que la personne prépare : sa session, la friterie de cette session et la personne. */
export interface CurrentOrder {
  sessionId: number;
  friterieId: string;
  userId: string;
}

export const friterieIdOf = (session: { friterie_id: string | null }): string => session.friterie_id ?? USUAL_FRITERIE_ID;

/** Les commandes passées à cette friterie, hors de la session en cours, de la plus récente à la plus ancienne. */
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

// Une commande non payée ne compte que si la friterie l'a quand même reçue : sa session a été commandée, et cette
// session appartient à la personne, est payée par la société ou date d'avant pay-first.
function wasPlaced(command: PastCommand, session: PastSession, userId: string): boolean {
  if (command.has_refund) return true;
  if (!session.is_ordered) return false;

  const isOwnSession = session.user_id === userId;
  const isFromBeforePayFirst = new Date(session.created_at) < OLD_SESSIONS_CREATED_BEFORE;

  return isOwnSession || session.is_paid_by_company || isFromBeforePayFirst;
}
