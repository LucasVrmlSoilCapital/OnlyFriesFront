// Rules of an account's picture, as plain functions: the front's tests run them too.

// Must match the ids of the front's ACCESSORY_GROUPS, in the same order: a test compares the two.
export const ACCESSORY_IDS: readonly string[] = [
  "paper-hat",
  "crown",
  "belgian-flag",
  "ketchup-splash",
  "onion-ring-glasses",
  "sunglasses",
  "heart-glasses",
  "diving-mask",
  "moustache",
  "beard",
  "fry-in-mouth",
  "bubble-gum",
  "yellow-background",
  "red-background",
  "green-background",
  "awning-background",
];

interface PictureMetadata {
  picture_accessories?: unknown;
}

/** The account's accessories: those of ACCESSORY_IDS, each one once, in the order of the list. */
export const accountAccessoryIdsOf = (metadata: PictureMetadata | undefined): string[] => {
  // A person writes what they want in their account: the value is checked at each read.
  const savedAccessoryIds = metadata?.picture_accessories;
  if (!Array.isArray(savedAccessoryIds)) return [];

  return ACCESSORY_IDS.filter((id) => savedAccessoryIds.includes(id));
};
