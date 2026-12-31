import { MenuItemOptionT, SelectedOption } from "../types/menu";

/** Les choix pris dans un groupe, tels que le panier les garde. Chacun doit être un choix du groupe. */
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
