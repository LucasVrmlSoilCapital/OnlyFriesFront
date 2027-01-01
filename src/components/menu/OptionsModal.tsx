import React from "react";
import { useTranslation } from "react-i18next";
import { MenuItemOptionT, MenuItemT, SelectedOption } from "../../types/menu";
import { formatPrice } from "../../utils/formatPrice";
import { Button, ModalWindow } from "../design";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { useOptionsModal } from "../../hooks/useOptionsModal";
import { getMenuName } from "../../utils/menuName";

interface OptionsModalProps {
  item: MenuItemT;
  onClose: () => void;
  onAddToCart: (item: MenuItemT, selectedOptions: SelectedOption[]) => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({ item, onClose, onAddToCart }) => {
  const { t } = useTranslation();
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
      title={getMenuName(item.name) || t("order.menu.unnamedItem")}
      width="wide"
      onCancel={onClose}
      summary={<QuantityAndTotal quantity={quantity} onQuantityChange={setQuantity} totalPrice={calculateTotalPrice()} />}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button disabled={!isValidSelection} onClick={handleAddToCart}>
            {t("order.options.add")}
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

const QuantityAndTotal: React.FC<QuantityAndTotalProps> = ({ quantity, onQuantityChange, totalPrice }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center justify-between gap-tight border-t-line border-dashed border-ink pt-inside">
      <div className="flex items-center gap-tight">
        <span className="font-medium">{t("order.options.quantity")}</span>
        <Button
          variant="secondary"
          shape="round"
          aria-label={t("order.options.decreaseQuantity")}
          onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
        >
          −
        </Button>
        <output aria-label={t("order.options.quantity")} className="w-8 text-center font-display text-heading">
          {quantity}
        </output>
        <Button variant="secondary" shape="round" aria-label={t("order.options.increaseQuantity")} onClick={() => onQuantityChange(quantity + 1)}>
          +
        </Button>
      </div>
      <p data-testid="options-total" className="flex gap-tight font-display text-heading">
        <span>{t("order.options.total")}</span>
        <span>{formatPrice(totalPrice)}</span>
      </p>
    </div>
  );
};

interface OptionGroupProps {
  option: MenuItemOptionT;
  chosenChoiceIds: number[];
  isFull: boolean;
  onChoiceChange: (choiceId: number, isChosen: boolean) => void;
}

const OptionGroup: React.FC<OptionGroupProps> = ({ option, chosenChoiceIds, isFull, onChoiceChange }) => {
  const { t } = useTranslation();
  const description = option.description?.fr || option.description?.en;
  const activeChoices = option.options.filter((choice) => choice.active);

  return (
    <fieldset className="mt-between">
      <legend className="font-display text-heading">
        {getMenuName(option.name) || t("order.options.unnamedOption")}
        {option.required && " *"}
      </legend>
      {description && <p className="text-note">{description}</p>}
      {option.max !== null && option.max > 1 && <p className="text-note">{t("order.options.maximum", { count: option.max })}</p>}
      {/* From 640px, the choices read on two columns. */}
      <div className="sm:grid sm:grid-cols-2 sm:gap-x-between">
        {activeChoices.map((choice) => {
          const isChosen = chosenChoiceIds.includes(choice.id);
          // A choice already taken stays enabled: the person can remove it.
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
              <span className="flex-1">{getMenuName(choice.name) || t("order.options.unnamedChoice")}</span>{" "}
              {choice.price.regular && <span className="font-medium">+{formatPrice(parseFloat(choice.price.regular))}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};
