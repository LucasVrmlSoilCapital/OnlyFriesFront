import React from "react";
import { MenuItemOptionT, MenuItemT, SelectedOption } from "../../types/menu";
import { formatPrice } from "../../utils/formatPrice";
import { Button, ModalWindow } from "../design";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { useOptionsModal } from "../../hooks/useOptionsModal";

interface OptionsModalProps {
  item: MenuItemT;
  onClose: () => void;
  onAddToCart: (item: MenuItemT, selectedOptions: SelectedOption[]) => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({ item, onClose, onAddToCart }) => {
  const {
    selectedOptions,
    quantity,
    setQuantity,
    handleOptionChange,
    canSelectMore,
    isValidSelection,
    calculateTotalPrice,
    getFormattedOptions,
  } = useOptionsModal(item);
  const description = item.description?.fr || item.description?.en;

  const handleAddToCart = () => {
    const chosenOptions = getFormattedOptions();

    for (let unit = 0; unit < quantity; unit++) {
      onAddToCart(item, chosenOptions);
    }

    onClose();
  };

  return (
    <ModalWindow
      title={item.name?.fr || item.name?.en || "Item"}
      width="wide"
      onCancel={onClose}
      summary={<QuantityAndTotal quantity={quantity} onQuantityChange={setQuantity} totalPrice={calculateTotalPrice()} />}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button disabled={!isValidSelection} onClick={handleAddToCart}>
            Ajouter
          </Button>
        </>
      }
    >
      {description && <p>{description}</p>}
      {item.options.map((option) => (
        <OptionGroup
          key={option.id}
          option={option}
          chosenChoiceIds={selectedOptions[option.id] || []}
          isFull={!canSelectMore(option)}
          onChoiceChange={(choiceId, isChosen) => handleOptionChange(option.id, choiceId, isChosen)}
        />
      ))}
    </ModalWindow>
  );
};

interface QuantityAndTotalProps {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  totalPrice: number;
}

const QuantityAndTotal: React.FC<QuantityAndTotalProps> = ({ quantity, onQuantityChange, totalPrice }) => (
  <div className="flex flex-wrap items-center justify-between gap-tight border-t-line border-dashed border-ink pt-inside">
    <div className="flex items-center gap-tight">
      <span className="font-medium">Quantité</span>
      <Button
        variant="secondary"
        shape="round"
        aria-label="Diminuer la quantité"
        onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
      >
        −
      </Button>
      <output aria-label="Quantité" className="w-8 text-center font-display text-heading">
        {quantity}
      </output>
      <Button variant="secondary" shape="round" aria-label="Augmenter la quantité" onClick={() => onQuantityChange(quantity + 1)}>
        +
      </Button>
    </div>
    <p data-testid="options-total" className="flex gap-tight font-display text-heading">
      <span>Total</span>
      <span>{formatPrice(totalPrice)}</span>
    </p>
  </div>
);

interface OptionGroupProps {
  option: MenuItemOptionT;
  chosenChoiceIds: number[];
  isFull: boolean;
  onChoiceChange: (choiceId: number, isChosen: boolean) => void;
}

const OptionGroup: React.FC<OptionGroupProps> = ({ option, chosenChoiceIds, isFull, onChoiceChange }) => {
  const description = option.description?.fr || option.description?.en;
  const activeChoices = option.options.filter((choice) => choice.active);

  return (
    <fieldset className="mt-between">
      <legend className="font-display text-heading">
        {option.name?.fr || option.name?.en || "Option"}
        {option.required && " *"}
      </legend>
      {description && <p className="text-note">{description}</p>}
      {option.max !== null && option.max > 1 && <p className="text-note">Maximum {option.max} choix</p>}
      {/* À partir de 640px, les choix se lisent sur deux colonnes. */}
      <div className="sm:grid sm:grid-cols-2 sm:gap-x-between">
        {activeChoices.map((choice) => {
          const isChosen = chosenChoiceIds.includes(choice.id);
          // Un choix déjà pris reste actif : la personne peut le retirer.
          const isUnavailable = isFull && !isChosen;

          return (
            <label key={choice.id} className={`flex items-center gap-tight py-tight ${isUnavailable ? "opacity-50" : ""}`}>
              <input
                type="checkbox"
                checked={isChosen}
                disabled={isUnavailable}
                onChange={(event) => onChoiceChange(choice.id, event.target.checked)}
                className={`h-between w-between shrink-0 accent-ink ${FOCUS_CLASSES}`}
              />
              <span className="flex-1">{choice.name?.fr || choice.name?.en || "Choix"}</span>{" "}
              {choice.price.regular && <span className="font-medium">+{formatPrice(parseFloat(choice.price.regular))}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};
