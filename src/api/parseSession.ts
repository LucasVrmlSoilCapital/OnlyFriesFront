import { USUAL_FRITERIE } from "../config/friterie";
import { Session, SessionResponse, SessionUser, UserCommand } from "../types/session";

export const parseSession = (response: SessionResponse): Session => {
  const { session } = response;
  const usersCommand = session.users_command ?? [];
  const isMainUser = usersCommand.length > 0;
  const ownCommands = session.user_command ? [session.user_command] : [];
  const visibleCommands = isMainUser ? usersCommand : ownCommands;

  return {
    ...session,
    friterieId: session.friterie_id ?? USUAL_FRITERIE.id,
    users_command: usersCommand,
    isMainUser,
    users: usersCommand.map(toSessionUser),
    visibleCommandsWithItems: visibleCommands.filter(hasItems),
  };
};

const toSessionUser = (command: UserCommand): SessionUser => ({
  id: command.user_id,
  email: command.user_email,
  name: command.user_name,
  accessoryIds: command.user_accessory_ids ?? [],
  has_ordered: hasItems(command),
  has_paid: command.has_refund,
});

const hasItems = (command: UserCommand): boolean => command.items.length > 0;
