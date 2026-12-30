import { ACCESSORY_GROUPS, type AccessoryGroupId, type AccessoryId } from "../config/accessories";

export type WornAccessories = Partial<Record<AccessoryGroupId, AccessoryId>>;

export const wornAccessoriesOf = (accessoryIds: readonly string[]): WornAccessories => {
  const worn: WornAccessories = {};
  for (const group of ACCESSORY_GROUPS) {
    const accessories: readonly { id: AccessoryId }[] = group.accessories;
    const accessory = accessories.find(({ id }) => accessoryIds.includes(id));
    if (accessory) {
      worn[group.id] = accessory.id;
    }
  }

  return worn;
};

/** Les identifiants des accessoires gardés dans le compte. La personne peut écrire n'importe quoi dans son compte : une valeur qui n'est pas une liste donne une liste vide, et un identifiant inconnu est ignoré. */
export const accountAccessoryIdsOf = (storedAccessories: unknown): AccessoryId[] =>
  Array.isArray(storedAccessories) ? Object.values(wornAccessoriesOf(storedAccessories)) : [];
