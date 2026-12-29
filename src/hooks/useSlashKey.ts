import { useEffect } from "react";

const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const MODAL_WINDOW_SELECTOR = "[aria-modal='true']";

/** Appelle onPress à la touche /, au lieu d'ouvrir la recherche du navigateur, sauf dans un champ, avec Ctrl ou Cmd, ou quand une fenêtre est ouverte. */
export const useSlashKey = (onPress: () => void, isListening: boolean) => {
  useEffect(() => {
    if (!isListening) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // Avec Ctrl ou Cmd, c'est un raccourci. Dans un champ, c'est un caractère à écrire.
      const isShortcut = event.ctrlKey || event.metaKey;
      const isTypedInField = (event.target as Element).closest?.(EDITABLE_SELECTOR);
      const isModalWindowOpen = document.querySelector(MODAL_WINDOW_SELECTOR) !== null;
      if (event.key !== "/" || isShortcut || isTypedInField || isModalWindowOpen) {
        return;
      }

      event.preventDefault();
      onPress();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onPress, isListening]);
};
