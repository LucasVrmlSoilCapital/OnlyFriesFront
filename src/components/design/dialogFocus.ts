import React, { useEffect } from "react";

const FOCUSABLE_SELECTOR =
  "button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])";

/**
 * On opening, the focus goes to the first control of the window. On closing, it goes back to where it was.
 * While `isOpen` is false, the window is still hidden and the focus does not move.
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

// At both ends of the window, Tab goes to the other end: the focus does not go to the page behind.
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
