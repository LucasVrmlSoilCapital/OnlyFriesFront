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
