import { MenuItemOptionT, SelectedOption } from "../types/menu";

/**
 * The choices taken in a group, as the cart keeps them. Each one must be a choice of the group.
 * The names are French whatever the language: the order stores them.
 */
export const toSelectedOption = (option: MenuItemOptionT, choiceIds: number[]): SelectedOption => ({
  optionId: option.id,
  optionName: option.name?.fr || option.name?.en || "Option",
  choices: choiceIds.map((choiceId) => {
    const choice = option.options.find((candidate) => candidate.id === choiceId)!;

    return {
      choiceId,
      choiceName: choice.name?.fr || choice.name?.en || "Choix",
      price: choice.price?.regular ? parseFloat(choice.price.regular) : 0,
    };
  }),
});
