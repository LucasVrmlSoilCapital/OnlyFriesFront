import { useMemo, useState } from "react";
import { MenuItemT } from "../types/menu";

interface CategoryGroup {
  id: string;
  name: string;
  items: MenuItemT[];
}

export const useMenuLogic = (menuData: MenuItemT[] | null) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const categoryGroups = useMemo(() => groupShownItemsByCategory(menuData ?? []), [menuData]);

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

// Seuls les articles affichés comptent : une catégorie sans aucun d'eux n'a pas de groupe.
// Les groupes et leurs articles gardent l'ordre du menu.
const groupShownItemsByCategory = (menu: MenuItemT[]): CategoryGroup[] => {
  const groupsById = new Map<string, CategoryGroup>();
  const shownItems = menu.filter((item) => item.active && !item.hidden);

  for (const item of shownItems) {
    const { id, name } = item.category;
    const group = groupsById.get(id) ?? { id, name: name.fr || name.en || "Catégorie", items: [] };
    group.items.push(item);
    groupsById.set(id, group);
  }

  return Array.from(groupsById.values());
};
