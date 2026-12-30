// Règles de l'image d'un compte, en fonctions simples : les tests du front les lancent aussi.

// Doit suivre les identifiants de ACCESSORY_GROUPS du front, dans le même ordre : un test compare les deux.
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

/** Les accessoires du compte : ceux de ACCESSORY_IDS, chacun une fois, dans l'ordre de la liste. */
export const accountAccessoryIdsOf = (metadata: PictureMetadata | undefined): string[] => {
  // Une personne écrit ce qu'elle veut dans son compte : la valeur se vérifie à chaque lecture.
  const savedAccessoryIds = metadata?.picture_accessories;
  if (!Array.isArray(savedAccessoryIds)) return [];

  return ACCESSORY_IDS.filter((id) => savedAccessoryIds.includes(id));
};
