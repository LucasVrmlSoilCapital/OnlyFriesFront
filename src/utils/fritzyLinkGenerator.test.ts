import { MenuItemT } from "../types/menu";
import { Item } from "../types/session";
import { generateFritzyLink } from "./fritzyLinkGenerator";

const friedOnions = { id: 1, name: { fr: "Oignons frits", en: "Fried onions" }, price: {}, active: true };

const toppings = {
  id: "toppings",
  restaurant: "gare",
  name: { fr: "Garnitures", en: "Toppings" },
  type: 1,
  options: [friedOnions],
  active: true,
  sort: 1,
  max: null,
  required: false,
  shorten: false,
};

const smallFries: MenuItemT = {
  id: "small-fries",
  name: { fr: "Petit ravier", en: "Small fries" },
  options: [toppings],
  active: true,
  hidden: false,
  category: { id: "fries", name: { fr: "Frites" }, shorten: false },
  category_sort: "1",
  description: {},
  image: "",
  price: { regular: 3, discounted: 0 },
  sort: "1",
};

const orderSavedInEnglish: Item = {
  id: 1,
  uuid_fritzy: "small-fries",
  name: "Small fries",
  price: 3,
  number: 2,
  comment: "",
  price_total: 6,
  extras: [
    {
      group_uuid: "toppings",
      group_name: { en: "Toppings", fr: "Toppings" },
      option_uuid: "toppings",
      selection_id: 1,
      choice_name: { en: "Fried onions", fr: "Fried onions" },
      qty: 1,
      price_unit: 0,
      price_total: 0,
    },
  ],
};

const readPrefill = (link: string) => JSON.parse(atob(new URL(link).searchParams.get("prefill")!));

describe("The Fritzy link", () => {
  test("fills the cart with the dishes and choices of an order saved in English, under the menu's names", () => {
    const usersWithItems = [{ user: { id: "ada", email: "ada@example.com" }, items: [orderSavedInEnglish] }];

    const link = generateFritzyLink(usersWithItems, [smallFries], "gare");

    expect(readPrefill(link!).value[0].items).toMatchObject([
      {
        id: "small-fries",
        qty: 2,
        extras: [{ option_id: "toppings", selection: { id: 1, name: { fr: "Oignons frits", en: "Fried onions" } } }],
      },
    ]);
  });
});
