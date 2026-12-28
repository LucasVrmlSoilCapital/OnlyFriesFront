import React from "react";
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

// Sur téléphone, les chips tiennent sur une ligne qui défile. À partir de 640px, elles passent à la ligne :
// une souris ne fait pas défiler la ligne facilement. La marge intérieure laisse voir l'ombre et le contour du focus.
const CHIP_LIST_CLASSES = "flex gap-tight overflow-x-auto p-1 [scrollbar-width:none] sm:flex-wrap";

interface CategoryChipsProps {
  categories: { id: string; name: string }[];
  selectedCategoryId: string | null;
  onSelect: (categoryId: string | null) => void;
}

export const CategoryChips: React.FC<CategoryChipsProps> = ({ categories, selectedCategoryId, onSelect }) => (
  <div role="group" aria-label="Catégories" className={CHIP_LIST_CLASSES}>
    <Chip name="Tout" isSelected={selectedCategoryId === null} onClick={() => onSelect(null)} />
    {categories.map(({ id, name }) => (
      <Chip key={id} name={name} isSelected={selectedCategoryId === id} onClick={() => onSelect(id)} />
    ))}
  </div>
);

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
