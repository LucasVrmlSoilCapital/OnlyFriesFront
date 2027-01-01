// Rules of an account's name, as plain functions: the front's tests run them too.

// Must match the front's NICKNAME_MAX_LENGTH.
export const NICKNAME_MAX_LENGTH = 24;

export interface AccountMetadata {
  full_name?: unknown;
  name?: unknown;
}

export interface Account {
  email?: string;
  user_metadata?: AccountMetadata;
}

/** The account's nickname (`full_name`), otherwise its other name (`name`), or `null`. */
export const accountNameOf = (metadata: AccountMetadata | undefined): string | null =>
  toShownName(metadata?.full_name) ?? toShownName(metadata?.name);

/** The account's name, otherwise the part of its email before the @, so that the scoreboard does not show the whole email. */
export const scoreboardNameOf = ({ email, user_metadata }: Account): string | null =>
  accountNameOf(user_metadata) ?? toShownName(email?.split("@")[0]);

// A person writes what they want in their account: the value is checked at each read.
const toShownName = (value: unknown): string | null => {
  if (typeof value !== "string") return null;

  // Array.from splits by code point, not by UTF-16 unit: an emoji of a single code point is not cut in two, a flag can be.
  const keptNameCharacters = Array.from(value.trim()).slice(0, NICKNAME_MAX_LENGTH);

  return keptNameCharacters.join("").trim() || null;
};
