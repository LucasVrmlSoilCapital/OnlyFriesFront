import { MenuItemOptionT, MenuItemT, SelectedOption } from "../types/menu";
import { PastItem } from "../types/session";
import { toSelectedOption } from "./toSelectedOption";

export interface LineToAdd {
  item: MenuItemT;
  selectedOptions: SelectedOption[];
  quantity: number;
}

export interface PastOrderMatch {
  linesToAdd: LineToAdd[];
  /** Ce qui n'entre pas au panier, à lire par la personne */
  notAdded: string[];
}

/**
 * Retrouve au menu du jour les articles et les choix d'une commande passée, par leurs identifiants Fritzy : un article
 * ou un choix renommé est retrouvé, un article ou un choix dont l'identifiant a changé ne l'est pas.
 */
export const matchPastOrder = (pastItems: PastItem[], menu: MenuItemT[]): PastOrderMatch => {
  const matches = pastItems.map((pastItem) => matchPastItem(pastItem, menu));
  const linesToAdd = matches.flatMap((match) => match.linesToAdd);
  const notAdded = matches.flatMap((match) => match.notAdded);
  const notAddedOnce = Array.from(new Set(notAdded));

  return { linesToAdd, notAdded: notAddedOnce };
};

const matchPastItem = (pastItem: PastItem, menu: MenuItemT[]): PastOrderMatch => {
  const item = menu.find(({ id, active, hidden }) => id === pastItem.uuid_fritzy && active && !hidden);
  if (!item) {
    const goneItemName = pastItem.name.trim();

    return { linesToAdd: [], notAdded: [goneItemName] };
  }

  const itemName = shownName(item.name);
  const selectedOptions = matchPastChoices(pastItem, item.options);
  const notAddedChoices = listNotAddedChoices(pastItem, selectedOptions).map((name) => `${name} (${itemName})`);

  // La fenêtre des options refuse un article sans choix dans un groupe obligatoire : le panier aussi
  const unfilledGroups = listUnfilledGroups(item.options, selectedOptions);
  if (unfilledGroups.length > 0) {
    const groupsToChoose = unfilledGroups.map((group) => `« ${shownName(group.name)} »`).join(", ");
    const chooseAgainMessage = `${itemName} : choisissez à nouveau ${groupsToChoose}`;

    return { linesToAdd: [], notAdded: [...notAddedChoices, chooseAgainMessage] };
  }

  const lineToAdd = { item, selectedOptions, quantity: pastItem.number };

  return { linesToAdd: [lineToAdd], notAdded: notAddedChoices };
};

// Seuls les choix actifs, dans la limite du groupe, sont repris : ceux que la fenêtre des options laisserait prendre
const matchPastChoices = (pastItem: PastItem, options: MenuItemOptionT[]): SelectedOption[] => {
  const selectedOptions = options.map((option) => toSelectedOption(option, pickChoiceIds(pastItem, option)));

  return selectedOptions.filter(({ choices }) => choices.length > 0);
};

const pickChoiceIds = (pastItem: PastItem, option: MenuItemOptionT): number[] => {
  const activeChoiceIds = new Set(option.options.filter((choice) => choice.active).map((choice) => choice.id));
  const activePastChoiceIds = pastItem.extras
    .filter((extra) => extra.group_uuid === option.id && activeChoiceIds.has(extra.selection_id))
    .map((extra) => extra.selection_id);

  return activePastChoiceIds.slice(0, option.max ?? activePastChoiceIds.length);
};

const listNotAddedChoices = (pastItem: PastItem, selectedOptions: SelectedOption[]): string[] => {
  const notAddedExtras = pastItem.extras.filter((extra) => !isSelected(extra, selectedOptions));

  return notAddedExtras.map((extra) => shownName(extra.choice_name));
};

const isSelected = (extra: PastItem["extras"][number], selectedOptions: SelectedOption[]): boolean => {
  const selectedOption = selectedOptions.find(({ optionId }) => optionId === extra.group_uuid);

  return selectedOption?.choices.some(({ choiceId }) => choiceId === extra.selection_id) ?? false;
};

const listUnfilledGroups = (options: MenuItemOptionT[], selectedOptions: SelectedOption[]): MenuItemOptionT[] => {
  const filledGroupIds = new Set(selectedOptions.map(({ optionId }) => optionId));

  return options.filter((option) => option.required && !filledGroupIds.has(option.id));
};

// Fritzy laisse des espaces à la fin de certains noms
const shownName = (name: { [lang: string]: string }): string => (name.fr || name.en || "").trim();
