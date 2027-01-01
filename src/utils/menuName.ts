import { getLanguage } from "../i18n";
import { MenuItemOptionT, OptionChoiceT } from "../types/menu";

/** Fritzy's name in the language shown, else its French one, else its English one. Empty when it has none. */
export const getMenuName = (name: { [lang: string]: string }): string =>
  name[getLanguage()] || name.fr || name.en || "";

/**
 * A name shown to the person who orders, as the order saves it. Every reader falls back to `fr`, so `fr` holds the name
 * whatever the language it was shown in.
 */
export const toSavedName = (shownName: string): { [lang: string]: string } => ({ [getLanguage()]: shownName, fr: shownName });

type MenuName = { [lang: string]: string };

/**
 * The French name of a group or choice of a saved order. A name saved in English has an `en` key: the French name then
 * comes from the menu. When the menu has none, the saved name is used instead.
 */
export const getFrenchName = (savedName: MenuName, menuName?: MenuName): string => {
  const wasSavedInEnglish = savedName.en !== undefined;

  return (wasSavedInEnglish && menuName?.fr) || savedName.fr || savedName.en || "";
};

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
  const menuChoice = findMenuChoice(findMenuGroup(options, groupId), choiceId);

  return getMenuName({ fr: frenchName, en: menuChoice?.name.en ?? "" });
};

export const findMenuGroup = (options: MenuItemOptionT[], groupId: string): MenuItemOptionT | undefined =>
  options.find(({ id }) => id === groupId);

export const findMenuChoice = (group: MenuItemOptionT | undefined, choiceId: number): OptionChoiceT | undefined =>
  group?.options.find(({ id }) => id === choiceId);
