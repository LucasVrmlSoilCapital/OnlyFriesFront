// Règles du nom d'un compte, en fonctions simples : les tests du front les lancent aussi.

export interface Account {
  email?: string;
  user_metadata?: { full_name?: string; name?: string };
}

/** Le nom du compte, sinon la partie de son email avant le @, pour que le classement ne montre pas l'email entier. */
export const scoreboardNameOf = ({ email, user_metadata }: Account): string | null =>
  user_metadata?.full_name || user_metadata?.name || email?.split("@")[0] || null;
