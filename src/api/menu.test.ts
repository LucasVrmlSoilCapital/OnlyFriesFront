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
    fritzyAnswers(answerWithout(path));

    await expect(getMenu()).rejects.toThrow(UnreadableMenuError);
  });
});
