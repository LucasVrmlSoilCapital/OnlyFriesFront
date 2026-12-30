import { wornAccessoriesOf } from "./wornAccessories";

describe("wornAccessoriesOf", () => {
  test("each accessory is worn in its own group", () => {
    const worn = wornAccessoriesOf(["moustache", "crown", "red-background", "sunglasses"]);

    expect(worn).toEqual({ headwear: "crown", eyewear: "sunglasses", face: "moustache", background: "red-background" });
  });

  test("an unknown id is ignored", () => {
    const worn = wornAccessoriesOf(["top-hat", "crown"]);

    expect(worn).toEqual({ headwear: "crown" });
  });

  test("of two accessories of one group, only the one ACCESSORY_GROUPS lists first is worn, whatever the order of the ids", () => {
    const worn = wornAccessoriesOf(["paper-hat", "crown"]);
    const wornFromReversedList = wornAccessoriesOf(["crown", "paper-hat"]);

    expect(worn).toEqual({ headwear: "paper-hat" });
    expect(wornFromReversedList).toEqual({ headwear: "paper-hat" });
  });
});
