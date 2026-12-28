import React from "react";
import { FOCUS_CLASSES } from "./focusClasses";

interface TextLinkProps {
  onClick: () => void;
  children: React.ReactNode;
}

// Un bouton dessiné comme un lien : il agit dans la page et ne mène à aucune adresse.
export const TextLink: React.FC<TextLinkProps> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className={`underline ${FOCUS_CLASSES}`}>
    {children}
  </button>
);
