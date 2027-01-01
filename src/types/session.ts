export interface ItemExtra {
  group_uuid: string;
  group_name: { [lang: string]: string };
  option_uuid: string;
  selection_id: number;
  choice_name: { [lang: string]: string };
  qty: number;
  price_unit: number;
  price_total: number;
}

export interface Item {
  id: number;
  uuid_fritzy: string;
  name: string;
  price: number;
  number: number;
  comment: string;
  price_total: number;
  extras: ItemExtra[];
}

export interface UserCommand {
  user_id: string;
  user_email: string;
  user_name: string | null;
  // Missing until the server's get_session function returns it
  user_accessory_ids?: string[];
  has_refund: boolean;
  items: Item[];
}

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  accessoryIds: string[];
  has_ordered: boolean;
  has_paid: boolean;
}

// Open, closed or ordered
export interface SessionState {
  isClosed: boolean;
  isOrdered: boolean;
}

export interface ReceivedSession {
  code: string;
  created_at: string;
  is_closed: boolean;
  is_ordered: boolean;
  is_paid_by_company: boolean;
  // Missing or null: the session uses the usual friterie
  friterie_id?: string | null;
  owner_name: string | null;
  owner_iban: string;
  owner_email: string;
  beneficiary_name: string | null;
  user_command: UserCommand | null;
  // Empty except for the session's creator
  users_command: UserCommand[];
}

export interface SessionResponse {
  session: ReceivedSession;
}

export interface Session extends ReceivedSession {
  friterieId: string;
  isMainUser: boolean;
  users: SessionUser[];
  // Orders with items: all of them for the session's creator, only their own for a participant
  visibleCommandsWithItems: UserCommand[];
}

// An item of a past order, without its prices: they come from today's menu
export type PastItem = Pick<Item, "uuid_fritzy" | "name" | "number"> & {
  extras: Pick<ItemExtra, "group_uuid" | "selection_id" | "choice_name">[];
};
