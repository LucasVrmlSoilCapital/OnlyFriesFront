import { getLanguage } from "../i18n";
import { MenuItemOptionT } from "../types/menu";

/** Fritzy's name in the language shown, else its French one, else its English one. Empty when it has none. */
export const getMenuName = (name: { [lang: string]: string }): string =>
  name[getLanguage()] || name.fr || name.en || "";

interface ChosenChoice {
  groupId: string;
  choiceId: number;
  frenchName: string;
}

/**
 * The name to show for a choice held by a cart or a saved order. They keep its French name only: the English one is
 * read from the item's groups of options.
 */
export const getChosenChoiceName = (options: MenuItemOptionT[], { groupId, choiceId, frenchName }: ChosenChoice): string => {
  const group = options.find(({ id }) => id === groupId);
  const menuChoice = group?.options.find(({ id }) => id === choiceId);

  return getMenuName({ fr: frenchName, en: menuChoice?.name.en ?? "" });
};
