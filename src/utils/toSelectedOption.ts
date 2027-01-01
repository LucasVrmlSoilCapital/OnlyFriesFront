import { i18n } from "../i18n";
import { MenuItemOptionT, SelectedOption } from "../types/menu";

/**
 * The choices taken in a group, as the cart keeps them. Each one must be a choice of the group.
 * The names are French whatever the language: the names in the app's language come from the menu.
 */
export const toSelectedOption = (option: MenuItemOptionT, choiceIds: number[]): SelectedOption => {
  const frenchText = i18n.getFixedT("fr");

  return {
    optionId: option.id,
    optionName: option.name?.fr || option.name?.en || frenchText("order.options.unnamedOption"),
    choices: choiceIds.map((choiceId) => {
      const choice = option.options.find((candidate) => candidate.id === choiceId)!;

      return {
        choiceId,
        choiceName: choice.name?.fr || choice.name?.en || frenchText("order.options.unnamedChoice"),
        price: choice.price?.regular ? parseFloat(choice.price.regular) : 0,
      };
    }),
  };
};
