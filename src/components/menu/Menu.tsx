import React from "react";
import { MenuFailure, MenuItemT } from "../../types/menu";
import { CategoryChips, LoadingSpinner, Tile } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useMenuLogic } from "../../hooks";

const BASE_IMAGE_URL = "https://assets.fritzy.be/";
const IMAGE_QUERY = "?quality=70&width=240&resize=contain&v=2";

// Une colonne de rangées sur téléphone, autant de colonnes de tuiles que la largeur en contient à partir de 640px.
const ITEM_GRID_CLASSES = "grid gap-inside sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))] sm:gap-between";

const FAILURE_BLOCKS: Record<MenuFailure, { title: string; text: string }> = {
  unreachable: {
    title: "Menu indisponible",
    text: "Fritzy ne répond pas. Rechargez la page dans quelques minutes.",
  },
  unreadable: {
    title: "Menu illisible",
    text: "Fritzy a changé son menu et OnlyFries ne sait plus le lire. Prévenez Max.",
  },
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
  const { selectedCategoryId, categoryGroups, shownCategoryGroups, handleCategorySelect } = useMenuLogic(menuData);

  return (
    <div className="w-full px-edge pb-24 pt-inside text-left font-body text-body text-ink lg:max-w-[calc(100%*2/3)] lg:pb-section">
      {isLoading ? (
        <div data-testid="menu-loading" className="flex h-[85vh] flex-col items-center justify-center gap-tight">
          <LoadingSpinner />
          <p className="text-note">Chargement du menu...</p>
        </div>
      ) : failure ? (
        <div data-testid="menu-unavailable" className={`p-between text-center ${BLOCK_CLASSES}`}>
          <h2 className="font-display text-heading">{FAILURE_BLOCKS[failure].title}</h2>
          <p>{FAILURE_BLOCKS[failure].text}</p>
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

const ItemGrid: React.FC<{ items: MenuItemT[]; onAddToCart: (item: MenuItemT) => void }> = ({ items, onAddToCart }) => (
  <div className={ITEM_GRID_CLASSES}>
    {items.map((item) => (
      <Tile
        key={item.id}
        name={item.name?.["fr"] || item.name?.["en"] || "Item"}
        price={item.price.regular}
        imageUrl={getPictureUrl(item.image)}
        onAdd={() => onAddToCart(item)}
      />
    ))}
  </div>
);

const getPictureUrl = (image: string) => {
  return image ? `${BASE_IMAGE_URL}${image}${IMAGE_QUERY}` : undefined;
};
