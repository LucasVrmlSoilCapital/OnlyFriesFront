import { getMenu } from "./menu";
import { UnreadableMenuError } from "./unreadableMenuError";

// Un article copié de la réponse de Fritzy du 29 décembre 2026, réduit à un groupe d'options et un choix.
const ravier = {
  id: "46c0323f-d30f-4a6a-b26e-ce0187998af1",
  allow_comment: true,
  active: true,
  hidden: false,
  name: { en: "Moyen ravier", fr: "Moyen ravier" },
  description: null,
  image: "1a0e864e-864e-4000-8e864e20a0.-.d18.webp",
  options: [
    {
      id: "d6218a93-8f20-4499-a5d6-e3c49c0333a7",
      max: 1,
      name: { en: "Sel", fr: "Sel" },
      options: [{ id: 1695216023306, name: { en: "Sans sel", fr: "Sans sel" }, price: {}, active: true }],
      required: false,
      description: null,
    },
  ],
  category: { id: "e09f67fa-a047-4ba0-9c7f-155838edebd2", name: { en: "Frites", fr: "Frites" } },
  price: { regular: 3.1, discounted: 0 },
};

const fritzyAnswers = (body: unknown) => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => body });
};

// Copie de la réponse sans le champ au bout du chemin, par exemple "data.0.price.regular".
const answerWithout = (path: string) => {
  const answer = JSON.parse(JSON.stringify({ data: [ravier] }));
  const keys = path.split(".");
  const field = keys.pop() as string;
  const holder = keys.reduce((object, key) => object[key], answer);
  delete holder[field];

  return answer;
};

describe("getMenu", () => {
  test("the menu asked is that of the given friterie", async () => {
    fritzyAnswers({ data: [ravier] });

    await getMenu("moustache-id");

    expect(global.fetch).toHaveBeenCalledWith("https://api.fritzy.be/menu/moustache-id");
  });

  test("today's item is read, its null description included", async () => {
    fritzyAnswers({ data: [ravier] });

    await expect(getMenu("moustache-id")).resolves.toEqual([ravier]);
  });

  test("a new field, or a missing or null optional field, is accepted", async () => {
    const { allow_comment, description, ...ravierWithoutOptionalFields } = ravier;
    const changedRavier = {
      ...ravierWithoutOptionalFields,
      stock: 3,
      price: { regular: 3.1, discounted: null },
    };

    fritzyAnswers({ data: [changedRavier] });

    await expect(getMenu("moustache-id")).resolves.toEqual([changedRavier]);
  });

  test("an item with no picture and an option with no maximum are accepted", async () => {
    const [salt] = ravier.options;
    const ravierWithNulls = { ...ravier, image: null, options: [{ ...salt, max: null }] };

    fritzyAnswers({ data: [ravierWithNulls] });

    await expect(getMenu("moustache-id")).resolves.toEqual([ravierWithNulls]);
  });

  test("an answer that is not JSON is refused as an unreadable menu", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError("Unexpected token < in JSON at position 0");
      },
    });

    await expect(getMenu("moustache-id")).rejects.toThrow(UnreadableMenuError);
  });

  test("a call without network is not reported as an unreadable menu", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(getMenu("moustache-id")).rejects.not.toThrow(UnreadableMenuError);
  });

  test("an HTTP error is not reported as an unreadable menu", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });

    await expect(getMenu("moustache-id")).rejects.not.toThrow(UnreadableMenuError);
  });

  test.each([
    "data",
    "data.0.id",
    "data.0.active",
    "data.0.hidden",
    "data.0.name",
    "data.0.name.fr",
    "data.0.image",
    "data.0.price",
    "data.0.price.regular",
    "data.0.category",
    "data.0.category.id",
    "data.0.category.name",
    "data.0.category.name.fr",
    "data.0.options",
    "data.0.options.0.id",
    "data.0.options.0.name.fr",
    "data.0.options.0.required",
    "data.0.options.0.max",
    "data.0.options.0.options",
    "data.0.options.0.options.0.id",
    "data.0.options.0.options.0.name.fr",
    "data.0.options.0.options.0.active",
    "data.0.options.0.options.0.price",
  ])("an answer without %s is refused as an unreadable menu", async (path) => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    fritzyAnswers(answerWithout(path));

    await expect(getMenu("moustache-id")).rejects.toThrow(UnreadableMenuError);
  });
});
