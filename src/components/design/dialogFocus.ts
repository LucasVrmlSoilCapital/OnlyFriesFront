import React, { useEffect } from "react";

const FOCUSABLE_SELECTOR =
  "button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])";

/**
 * À l'ouverture, le focus va au premier contrôle de la fenêtre. À la fermeture, il revient où il était.
 * Tant que `isOpen` est faux, la fenêtre est encore cachée et le focus ne bouge pas.
 */
export const useFocusOnOpen = (windowRef: React.RefObject<HTMLElement | null>, isOpen = true) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const opener = document.activeElement as HTMLElement | null;
    windowRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();

    return () => opener?.focus();
  }, [windowRef, isOpen]);
};

// Aux deux bouts de la fenêtre, Tab passe à l'autre bout : le focus ne va pas à la page derrière.
export const wrapTabInside = (event: React.KeyboardEvent<HTMLElement>) => {
  const controls = event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  const firstControl = controls[0];
  const lastControl = controls[controls.length - 1];
  const isAtStart = document.activeElement === firstControl || document.activeElement === event.currentTarget;

  if (event.shiftKey && isAtStart) {
    event.preventDefault();
    lastControl.focus();
  } else if (!event.shiftKey && document.activeElement === lastControl) {
    event.preventDefault();
    firstControl.focus();
  }
};
