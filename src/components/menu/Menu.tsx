import React from "react";
import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { MenuFailure, MenuItemT } from "../../types/menu";
import { CategoryChips, LoadingSpinner, Tile } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useMenuLogic } from "../../hooks";
import { getMenuName } from "../../utils/menuName";

const BASE_IMAGE_URL = "https://assets.fritzy.be/";
const IMAGE_QUERY = "?quality=70&width=240&resize=contain&v=2";

// One column of rows on a phone; from 640px, as many columns of tiles as the width holds.
const ITEM_GRID_CLASSES = "grid gap-inside sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-between";

const FAILURE_BLOCKS: Record<MenuFailure, { titleKey: ParseKeys; textKey: ParseKeys }> = {
  unreachable: { titleKey: "order.menu.unreachable.title", textKey: "order.menu.unreachable.text" },
  unreadable: { titleKey: "order.menu.unreadable.title", textKey: "order.menu.unreadable.text" },
};

export const Menu = ({
  onAddToCart,
  menuData,
  isLoading,
  failure,
}: {
  onAddToCart: (item: MenuItemT) => void;
  menuData: MenuItemT[] | null;
  isLoading: boolean;
  failure: MenuFailure | null;
}) => {
  const { t } = useTranslation();
  const { selectedCategoryId, categoryGroups, shownCategoryGroups, handleCategorySelect } = useMenuLogic(menuData);

  return (
    <div className="w-full px-edge pb-24 pt-inside text-left font-body text-body text-ink lg:max-w-[calc(100%*2/3)] lg:pb-section">
      {isLoading ? (
        <div data-testid="menu-loading" className="flex h-[85vh] flex-col items-center justify-center gap-tight">
          <LoadingSpinner />
          <p className="text-note">{t("order.menu.loading")}</p>
        </div>
      ) : failure ? (
        <div data-testid="menu-unavailable" className={`p-between text-center ${BLOCK_CLASSES}`}>
          <h2 className="font-display text-heading">{t(FAILURE_BLOCKS[failure].titleKey)}</h2>
          <p>{t(FAILURE_BLOCKS[failure].textKey)}</p>
        </div>
      ) : (
        <>
          <CategoryChips
            categories={categoryGroups}
            selectedCategoryId={selectedCategoryId}
            onSelect={handleCategorySelect}
          />
          {shownCategoryGroups.map(({ id, name, items }) => (
            <section key={id} aria-label={name} className="pt-between">
              <h2 className="mb-inside font-display text-heading uppercase">{name}</h2>
              <ItemGrid items={items} onAddToCart={onAddToCart} />
            </section>
          ))}
        </>
      )}
    </div>
  );
};

const ItemGrid: React.FC<{ items: MenuItemT[]; onAddToCart: (item: MenuItemT) => void }> = ({ items, onAddToCart }) => {
  const { t } = useTranslation();

  return (
    <div className={ITEM_GRID_CLASSES}>
      {items.map((item) => (
        <Tile
          key={item.id}
          name={getMenuName(item.name) || t("order.menu.unnamedItem")}
          price={item.price.regular}
          imageUrl={getPictureUrl(item.image)}
          onAdd={() => onAddToCart(item)}
        />
      ))}
    </div>
  );
};

const getPictureUrl = (image: string) => {
  return image ? `${BASE_IMAGE_URL}${image}${IMAGE_QUERY}` : undefined;
};
