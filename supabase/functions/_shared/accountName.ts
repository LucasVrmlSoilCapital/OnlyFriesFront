// Règles du nom d'un compte, en fonctions simples : les tests du front les lancent aussi.

// Doit suivre NICKNAME_MAX_LENGTH du front.
export const NICKNAME_MAX_LENGTH = 24;

export interface AccountMetadata {
  full_name?: unknown;
  name?: unknown;
}

export interface Account {
  email?: string;
  user_metadata?: AccountMetadata;
}

/** Le pseudo du compte (`full_name`), sinon son autre nom (`name`), ou `null`. */
export const accountNameOf = (metadata: AccountMetadata | undefined): string | null =>
  toShownName(metadata?.full_name) ?? toShownName(metadata?.name);

/** Le nom du compte, sinon la partie de son email avant le @, pour que le classement ne montre pas l'email entier. */
export const scoreboardNameOf = ({ email, user_metadata }: Account): string | null =>
  accountNameOf(user_metadata) ?? toShownName(email?.split("@")[0]);

// Une personne écrit ce qu'elle veut dans son compte : la valeur se vérifie à chaque lecture.
const toShownName = (value: unknown): string | null => {
  if (typeof value !== "string") return null;

  // Array.from sépare par point de code et non par unité UTF-16 : un emoji d'un seul point de code n'est pas coupé en deux, un drapeau peut l'être.
  const keptNameCharacters = Array.from(value.trim()).slice(0, NICKNAME_MAX_LENGTH);

  return keptNameCharacters.join("").trim() || null;
};
