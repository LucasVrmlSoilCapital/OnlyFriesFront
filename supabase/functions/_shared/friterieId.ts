const FRITERIE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Un front plus ancien, sans le choix de la friterie, n'envoie pas de `friterie_id`.
export const isFriterieIdOrAbsent = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === "string" && FRITERIE_ID_PATTERN.test(value));
