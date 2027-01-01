import React from "react";
import { FOCUS_CLASSES } from "./focusClasses";

interface TextLinkProps {
  onClick: () => void;
  children: React.ReactNode;
}

// A button drawn like a link: it acts in the page and leads to no address.
export const TextLink: React.FC<TextLinkProps> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className={`underline ${FOCUS_CLASSES}`}>
    {children}
  </button>
);
