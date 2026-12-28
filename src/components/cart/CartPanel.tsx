import React from "react";
import { Button, LoadingSpinner } from "../design";

interface CartPanelProps {
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Plein écran et fermé par défaut sous la largeur `lg`, toujours visible sur le côté à partir de `lg`. */
export const CartPanel: React.FC<CartPanelProps> = ({ isOpen, isLoading, onClose, children }) => {
  return (
    <div
      data-testid="cart-panel"
      className={`${isOpen ? "flex" : "hidden"} lg:flex flex-col gap-inside fixed inset-0 z-[60] overflow-auto overscroll-contain bg-page p-edge text-left font-body text-body text-ink lg:left-auto lg:bottom-auto lg:top-top-bar lg:z-0 lg:w-1/3 lg:h-[calc(100vh-theme(spacing.top-bar))] lg:pt-inside`}
    >
      <div className="flex justify-end lg:hidden">
        <Button onClick={onClose} variant="secondary" shape="round" aria-label="Fermer le panier">
          ×
        </Button>
      </div>

      {isLoading ? (
        <div className="m-auto flex flex-col items-center gap-tight">
          <LoadingSpinner />
          <p className="text-note">Chargement du panier...</p>
        </div>
      ) : (
        // Un conteneur à hauteur libre : le ticket n'est pas écrasé par la hauteur du panneau.
        <div>{children}</div>
      )}
    </div>
  );
};
