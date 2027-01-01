import { MenuItemOptionT } from "../types/menu";
import { toSelectedOption } from "./toSelectedOption";

describe("The choices kept from a group", () => {
  test("gives an unnamed group and an unnamed choice a French name, even in an English app, because the order stores these names", () => {
    const unnamedGroup: MenuItemOptionT = {
      id: "sauce",
      restaurant: "gare",
      name: {},
      type: 1,
      options: [{ id: 1, name: {}, price: {}, active: true }],
      active: true,
      sort: 1,
      max: null,
      required: false,
      shorten: false,
    };

    const selectedOption = toSelectedOption(unnamedGroup, [1]);

    expect(selectedOption.optionName).toBe("Option");
    expect(selectedOption.choices[0].choiceName).toBe("Choix");
  });
});
