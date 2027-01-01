import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { MenuItemT } from "../types/menu";
import { getMenuName } from "../utils/menuName";

interface CategoryGroup {
  id: string;
  name: MenuItemT["category"]["name"];
  items: MenuItemT[];
}

export const useMenuLogic = (menuData: MenuItemT[] | null) => {
  const { t } = useTranslation();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const itemGroups = useMemo(() => groupShownItemsByCategory(menuData ?? []), [menuData]);
  // Named outside the memo: the names follow a change of language.
  const categoryGroups = itemGroups.map((group) => ({
    ...group,
    name: getMenuName(group.name) || t("order.menu.unnamedCategory"),
  }));

  const shownCategoryGroups = selectedCategoryId
    ? categoryGroups.filter((group) => group.id === selectedCategoryId)
    : categoryGroups;

  return {
    // State
    selectedCategoryId,
    categoryGroups,
    shownCategoryGroups,

    // Actions
    handleCategorySelect: setSelectedCategoryId,
  };
};

// Only the shown items count: a category with none of them has no group.
// The groups and their items keep the order of the menu.
const groupShownItemsByCategory = (menu: MenuItemT[]): CategoryGroup[] => {
  const groupsById = new Map<string, CategoryGroup>();
  const shownItems = menu.filter((item) => item.active && !item.hidden);

  for (const item of shownItems) {
    const { id, name } = item.category;
    const group = groupsById.get(id) ?? { id, name, items: [] };
    group.items.push(item);
    groupsById.set(id, group);
  }

  return Array.from(groupsById.values());
};
