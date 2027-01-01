import { useEffect } from "react";

/** Appelle onPress à la touche Échap, même quand le focus est sorti de la fenêtre ouverte. */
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
