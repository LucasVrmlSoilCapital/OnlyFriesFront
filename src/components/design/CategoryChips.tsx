import React from "react";
import { useTranslation } from "react-i18next";
import { cva } from "class-variance-authority";
import { FOCUS_CLASSES } from "./focusClasses";

const chipVariants = cva(
  [
    "shrink-0 whitespace-nowrap rounded-block border-line border-ink px-inside py-tight font-body text-body font-medium shadow-hard-sm",
    FOCUS_CLASSES,
  ],
  {
    variants: {
      state: {
        selected: "bg-ink text-page",
        unselected: "bg-block text-ink",
      },
    },
  }
);

// On a phone, the chips sit on one scrolling line. From 640px they wrap, because a mouse does not scroll
// a line easily. The padding leaves room for the shadow and the focus outline.
const CHIP_LIST_CLASSES = "flex gap-tight overflow-x-auto p-1 [scrollbar-width:none] sm:flex-wrap";

interface CategoryChipsProps {
  categories: { id: string; name: string }[];
  selectedCategoryId: string | null;
  onSelect: (categoryId: string | null) => void;
}

export const CategoryChips: React.FC<CategoryChipsProps> = ({ categories, selectedCategoryId, onSelect }) => {
  const { t } = useTranslation();

  return (
    <div role="group" aria-label={t("common.categories.label")} className={CHIP_LIST_CLASSES}>
      <Chip name={t("common.categories.all")} isSelected={selectedCategoryId === null} onClick={() => onSelect(null)} />
      {categories.map(({ id, name }) => (
        <Chip key={id} name={name} isSelected={selectedCategoryId === id} onClick={() => onSelect(id)} />
      ))}
    </div>
  );
};

const Chip: React.FC<{ name: string; isSelected: boolean; onClick: () => void }> = ({ name, isSelected, onClick }) => (
  <button
    type="button"
    aria-pressed={isSelected}
    onClick={onClick}
    className={chipVariants({ state: isSelected ? "selected" : "unselected" })}
  >
    {name}
  </button>
);
