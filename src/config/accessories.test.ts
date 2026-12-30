import { ACCESSORY_GROUPS } from "./accessories";

describe("ACCESSORY_GROUPS", () => {
  test("headwear, eyewear, face and background each offer four choices or more", () => {
    const checkedGroups = ACCESSORY_GROUPS.map(({ id, accessories }) => ({ id, hasAtLeastFourChoices: accessories.length >= 4 }));

    expect(checkedGroups).toEqual([
      { id: "headwear", hasAtLeastFourChoices: true },
      { id: "eyewear", hasAtLeastFourChoices: true },
      { id: "face", hasAtLeastFourChoices: true },
      { id: "background", hasAtLeastFourChoices: true },
    ]);
  });

  test("no two accessories share an id", () => {
    const accessoryIds = ACCESSORY_GROUPS.flatMap(({ accessories }) => accessories.map(({ id }): string => id));

    expect(new Set(accessoryIds).size).toBe(accessoryIds.length);
  });
});
