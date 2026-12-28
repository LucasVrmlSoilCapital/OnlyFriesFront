import { Session, SessionResponse, SessionUser, UserCommand } from "../types/session";

export const parseSession = (response: SessionResponse): Session => {
  const { session } = response;
  const usersCommand = session.users_command ?? [];
  const isMainUser = usersCommand.length > 0;
  const ownCommands = session.user_command ? [session.user_command] : [];
  const visibleCommands = isMainUser ? usersCommand : ownCommands;

  return {
    ...session,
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
  has_ordered: hasItems(command),
  has_refund: command.has_refund,
});

const hasItems = (command: UserCommand): boolean => command.items.length > 0;
