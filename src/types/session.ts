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
  // Absent tant que la fonction get_session du serveur ne le donne pas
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

// Ouverte, clôturée ou commandée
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
  // Absent ou null : la session utilise la friterie habituelle
  friterie_id?: string | null;
  owner_name: string | null;
  owner_iban: string;
  owner_email: string;
  beneficiary_name: string | null;
  user_command: UserCommand | null;
  // Vide sauf pour le créateur de la session
  users_command: UserCommand[];
}

export interface SessionResponse {
  session: ReceivedSession;
}

export interface Session extends ReceivedSession {
  friterieId: string;
  isMainUser: boolean;
  users: SessionUser[];
  // Commandes avec des articles : toutes pour le créateur de la session, seulement la sienne pour un participant
  visibleCommandsWithItems: UserCommand[];
}

// Un article d'une commande passée, sans ses prix : ils viennent du menu du jour
export type PastItem = Pick<Item, "uuid_fritzy" | "name" | "number"> & {
  extras: Pick<ItemExtra, "group_uuid" | "selection_id" | "choice_name">[];
};
