import { useEffect } from "react";

/** Calls onPress on the Escape key, even when the focus has left the open window. */
export const useEscapeKey = (onPress: () => void, isListening: boolean) => {
  useEffect(() => {
    if (!isListening) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onPress();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onPress, isListening]);
};
