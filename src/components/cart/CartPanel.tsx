import React from 'react';
import { LoadingSpinner } from '../ui';

interface CartPanelProps {
  isLoading: boolean;
  children: React.ReactNode;
}

export const CartPanel: React.FC<CartPanelProps> = ({ isLoading, children }) => {
  return (
    <div className="z-0 w-1/3 bg-cream-300 p-6 fixed right-0 h-[calc(100vh-84px)] top-[84px] shadow-medium border-l border-cream-400 overflow-auto flex flex-col">
      {isLoading ? (
        <div className="m-auto flex flex-col items-center gap-4">
          <LoadingSpinner size="lg" />
          <p className="text-neutral-600 font-medium">Chargement du panier...</p>
        </div>
      ) : (
        children
      )}
    </div>
  );
};
