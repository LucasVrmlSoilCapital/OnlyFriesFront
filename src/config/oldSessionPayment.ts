// À supprimer avec l'item `drop-old-session-payment`, une fois les anciennes commandes payées.
// Supprimer aussi `OLD_SESSIONS_CREATED_BEFORE` dans la fonction `set_has_refund` et dans
// `supabase/functions/_shared/lastOrderRules.ts`.
// Avant pay-first, on commandait d'abord et on payait ensuite : une commande non marquée payée
// d'une telle session a été envoyée à la friterie et reste à payer.
// Le 19/12/2026 convient comme limite : aucune vraie session entre cette date et la réouverture de la friterie.
const OLD_SESSIONS_CREATED_BEFORE = new Date("2026-12-19T00:00:00+01:00");

export const isSessionFromBeforePayFirst = (createdAt: string | undefined): boolean =>
  createdAt !== undefined && new Date(createdAt) < OLD_SESSIONS_CREATED_BEFORE;
