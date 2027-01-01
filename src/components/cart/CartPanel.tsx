import React from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingSpinner } from "../design";

interface CartPanelProps {
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Full screen and closed by default under the `lg` width, always shown at the side from `lg`. */
export const CartPanel: React.FC<CartPanelProps> = ({ isOpen, isLoading, onClose, children }) => {
  const { t } = useTranslation();

  return (
    <div
      data-testid="cart-panel"
      className={`${isOpen ? "flex" : "hidden"} lg:flex flex-col gap-inside fixed inset-0 z-[60] overflow-auto overscroll-contain bg-page p-edge text-left font-body text-body text-ink lg:left-auto lg:bottom-auto lg:top-top-bar lg:z-0 lg:w-1/3 lg:h-[calc(100vh-theme(spacing.top-bar))] lg:pt-inside`}
    >
      <div className="flex justify-end lg:hidden">
        <Button onClick={onClose} variant="secondary" shape="round" aria-label={t("order.cart.close")}>
          ×
        </Button>
      </div>

      {isLoading ? (
        <div className="m-auto flex flex-col items-center gap-tight">
          <LoadingSpinner />
          <p className="text-note">{t("order.cart.loading")}</p>
        </div>
      ) : (
        // A container of free height: the height of the panel does not squash the receipt.
        <div>{children}</div>
      )}
    </div>
  );
};
