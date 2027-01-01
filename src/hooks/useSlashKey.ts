import { useEffect } from "react";

const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const MODAL_WINDOW_SELECTOR = "[aria-modal='true']";

/** Calls onPress on the / key, instead of opening the browser's search, except in a field, with Ctrl or Cmd, or when a window is open. */
export const useSlashKey = (onPress: () => void, isListening: boolean) => {
  useEffect(() => {
    if (!isListening) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // With Ctrl or Cmd, it is a shortcut. In a field, it is a character to type.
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
