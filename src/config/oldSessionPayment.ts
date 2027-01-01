// To delete with the item `drop-old-session-payment`, once the old orders are paid.
// Also delete `OLD_SESSIONS_CREATED_BEFORE` in the `set_has_refund` function and in
// `supabase/functions/_shared/lastOrderRules.ts`.
// Before pay-first, people ordered first and paid afterwards: an order of such a session
// that is not marked as paid was sent to the friterie and is still to be paid.
// 19/12/2026 works as the limit: no real session between that date and the reopening of the friterie.
const OLD_SESSIONS_CREATED_BEFORE = new Date("2026-12-19T00:00:00+01:00");

export const isSessionFromBeforePayFirst = (createdAt: string | undefined): boolean =>
  createdAt !== undefined && new Date(createdAt) < OLD_SESSIONS_CREATED_BEFORE;
