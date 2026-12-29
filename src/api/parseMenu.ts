import { MenuItemT } from "../types/menu";
import { UnreadableMenuError } from "./unreadableMenuError";

type Fields = Record<string, unknown>;

// Ce fichier nomme les champs obligatoires de la réponse de Fritzy, et aucun autre n'est vérifié. La description,
// que l'application affiche, n'est pas obligatoire : Fritzy l'envoie à null sur certains articles.
export const parseMenu = (answer: unknown): MenuItemT[] => {
  if (!isObject(answer) || !isListOf(answer.data, isReadableItem)) {
    throw new UnreadableMenuError();
  }

  return answer.data as MenuItemT[];
};

const isObject = (value: unknown): value is Fields => typeof value === "object" && value !== null;

const isListOf = (value: unknown, isReadable: (element: Fields) => boolean): boolean =>
  Array.isArray(value) && value.every((element) => isObject(element) && isReadable(element));

const isReadableItem = ({ id, active, hidden, name, image, price, category, options }: Fields): boolean =>
  isText(id) &&
  isBoolean(active) &&
  isBoolean(hidden) &&
  isFrenchName(name) &&
  (image === null || isText(image)) &&
  isObject(price) &&
  isNumber(price.regular) &&
  isObject(category) &&
  isText(category.id) &&
  isFrenchName(category.name) &&
  isListOf(options, isReadableOption);

const isText = (value: unknown): boolean => typeof value === "string";

const isBoolean = (value: unknown): boolean => typeof value === "boolean";

const isFrenchName = (name: unknown): boolean => isObject(name) && isText(name.fr);

const isNumber = (value: unknown): boolean => typeof value === "number";

const isReadableOption = ({ id, name, required, max, options }: Fields): boolean =>
  isText(id) &&
  isFrenchName(name) &&
  isBoolean(required) &&
  (max === null || isNumber(max)) &&
  isListOf(options, isReadableChoice);

// Le prix d'un choix gratuit est un objet vide.
const isReadableChoice = ({ id, name, active, price }: Fields): boolean =>
  isNumber(id) && isFrenchName(name) && isBoolean(active) && isObject(price);
