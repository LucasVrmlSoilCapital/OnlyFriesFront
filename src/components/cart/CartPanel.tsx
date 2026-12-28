import React from 'react';
import { Button, LoadingSpinner } from '../ui';

interface CartPanelProps {
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Plein écran et fermé par défaut sous la largeur `lg`, toujours visible sur le côté à partir de `lg`. */
export const CartPanel: React.FC<CartPanelProps> = ({ isOpen, isLoading, onClose, children }) => {
  return (
    <section
      aria-label="Mon panier"
      className={`${isOpen ? "flex" : "hidden"} lg:flex flex-col fixed inset-0 z-[60] overflow-auto overscroll-contain bg-cream-300 p-6 lg:left-auto lg:bottom-auto lg:top-top-bar lg:z-0 lg:w-1/3 lg:h-[calc(100vh-theme(spacing.top-bar))] lg:shadow-medium lg:border-l lg:border-cream-400`}
    >
      <Button
        onClick={onClose}
        variant="ghost"
        size="sm"
        aria-label="Fermer le panier"
        className="absolute top-7 right-4 lg:hidden"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </Button>

      {isLoading ? (
        <div className="m-auto flex flex-col items-center gap-4">
          <LoadingSpinner size="lg" />
          <p className="text-neutral-600 font-medium">Chargement du panier...</p>
        </div>
      ) : (
        children
      )}
    </section>
  );
};
