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

/** The ids of the accessories kept in the account. The person can write anything in their account: a value that is not a list gives an empty list, and an unknown id is ignored. */
export const accountAccessoryIdsOf = (storedAccessories: unknown): AccessoryId[] =>
  Array.isArray(storedAccessories) ? Object.values(wornAccessoriesOf(storedAccessories)) : [];
