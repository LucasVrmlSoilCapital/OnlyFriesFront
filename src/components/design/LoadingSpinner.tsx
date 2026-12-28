import React from "react";

// La bordure prend la couleur du texte qui l'entoure : le spinner reste visible dans un bouton.
export const LoadingSpinner: React.FC = () => (
  <span
    role="status"
    aria-label="Chargement"
    className="inline-block h-between w-between shrink-0 animate-spin rounded-full border-line border-current border-r-transparent"
  >
    <span className="sr-only">Chargement</span>
  </span>
);
