import { i18n } from "../i18n";
import { MenuItemOptionT, MenuItemT, SelectedOption } from "../types/menu";
import { PastItem } from "../types/session";
import { findMenuChoice, findMenuGroup, getChosenChoiceName, getFrenchName, getMenuName } from "./menuName";
import { toSelectedOption } from "./toSelectedOption";

export interface LineToAdd {
  item: MenuItemT;
  selectedOptions: SelectedOption[];
  quantity: number;
}

type MenuName = MenuItemT["name"];

/**
 * A part of the past order that could not be put in the cart. It holds no sentence, because `describeNotAdded` writes the
 * sentence in the language shown.
 */
export type NotAdded =
  | { kind: "item"; itemName: MenuName }
  | { kind: "choice"; extra: PastItem["extras"][number]; options: MenuItemOptionT[]; itemName: MenuName }
  | { kind: "unfilledGroups"; itemName: MenuName; unfilledGroupNames: MenuName[] };

export interface PastOrderMatch {
  linesToAdd: LineToAdd[];
  notAdded: NotAdded[];
}

/**
 * Finds the items and choices of a past order in today's menu, by their Fritzy ids: a renamed item or choice is found,
 * an item or a choice whose id changed is not.
 */
export const matchPastOrder = (pastItems: PastItem[], menu: MenuItemT[]): PastOrderMatch => {
  const matches = pastItems.map((pastItem) => matchPastItem(pastItem, menu));
  const linesToAdd = matches.flatMap((match) => match.linesToAdd);
  const notAdded = matches.flatMap((match) => match.notAdded);

  return { linesToAdd, notAdded };
};

/** The lines to read, in the language shown. A line that comes twice is listed once. */
export const describeNotAdded = (notAdded: NotAdded[]): string[] => {
  const lines = notAdded.map(describeLine);

  return Array.from(new Set(lines));
};

const matchPastItem = (pastItem: PastItem, menu: MenuItemT[]): PastOrderMatch => {
  const item = menu.find(({ id }) => id === pastItem.uuid_fritzy);
  if (!item || !item.active || item.hidden) {
    // The order holds the item's name only in the language of the person who ordered. Fritzy's menu still lists an
    // inactive or hidden item, so its names come from there.
    const goneItemName = item?.name ?? { fr: pastItem.name };

    return { linesToAdd: [], notAdded: [{ kind: "item", itemName: goneItemName }] };
  }

  const selectedOptions = matchPastChoices(pastItem, item.options);
  const notAddedChoices = listNotAddedExtras(pastItem, selectedOptions).map(
    (extra): NotAdded => ({ kind: "choice", extra, options: item.options, itemName: item.name })
  );

  // The options window refuses an item with no choice in a required group: the cart does too
  const unfilledGroups = listUnfilledGroups(item.options, selectedOptions);
  if (unfilledGroups.length > 0) {
    const unfilledGroupNames = unfilledGroups.map((group) => group.name);

    return { linesToAdd: [], notAdded: [...notAddedChoices, { kind: "unfilledGroups", itemName: item.name, unfilledGroupNames }] };
  }

  const lineToAdd = { item, selectedOptions, quantity: pastItem.number };

  return { linesToAdd: [lineToAdd], notAdded: notAddedChoices };
};

// Only active choices, within the limit of the group, are taken again: those the options window would let the person take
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

const listNotAddedExtras = (pastItem: PastItem, selectedOptions: SelectedOption[]): PastItem["extras"] =>
  pastItem.extras.filter((extra) => !isSelected(extra, selectedOptions));

const isSelected = (extra: PastItem["extras"][number], selectedOptions: SelectedOption[]): boolean => {
  const selectedOption = selectedOptions.find(({ optionId }) => optionId === extra.group_uuid);

  return selectedOption?.choices.some(({ choiceId }) => choiceId === extra.selection_id) ?? false;
};

const listUnfilledGroups = (options: MenuItemOptionT[], selectedOptions: SelectedOption[]): MenuItemOptionT[] => {
  const filledGroupIds = new Set(selectedOptions.map(({ optionId }) => optionId));

  return options.filter((option) => option.required && !filledGroupIds.has(option.id));
};

const describeLine = (notAdded: NotAdded): string => {
  const itemName = shownName(notAdded.itemName);

  switch (notAdded.kind) {
    case "item":
      return itemName;
    case "choice":
      return i18n.t("order.lastOrder.notAddedChoice", { choice: describeChoice(notAdded), item: itemName });
    case "unfilledGroups": {
      const quotedGroups = notAdded.unfilledGroupNames.map((name) =>
        i18n.t("order.lastOrder.quotedGroup", { group: shownName(name) })
      );

      return i18n.t("order.lastOrder.chooseAgain", { item: itemName, groups: quotedGroups.join(", ") });
    }
  }
};

const describeChoice = ({ extra, options }: Extract<NotAdded, { kind: "choice" }>): string => {
  const menuChoice = findMenuChoice(findMenuGroup(options, extra.group_uuid), extra.selection_id);
  const frenchName = getFrenchName(extra.choice_name, menuChoice?.name);
  const chosenChoice = { groupId: extra.group_uuid, choiceId: extra.selection_id, frenchName };

  return getChosenChoiceName(options, chosenChoice).trim();
};

// Fritzy leaves spaces at the end of some names
const shownName = (name: MenuName): string => getMenuName(name).trim();
