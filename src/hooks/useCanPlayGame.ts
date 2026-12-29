import { useSyncExternalStore } from "react";

// Le jeu se joue au clavier et à la souris, sur un écran large : pas sur un téléphone.
const PLAYABLE_SCREEN_QUERY = "(pointer: fine) and (min-width: 1024px)";

const subscribeToScreen = (onChange: () => void) => {
  const screen = window.matchMedia(PLAYABLE_SCREEN_QUERY);
  screen.addEventListener("change", onChange);

  return () => screen.removeEventListener("change", onChange);
};

const isScreenPlayable = () => window.matchMedia(PLAYABLE_SCREEN_QUERY).matches;

export const useCanPlayGame = (): boolean => useSyncExternalStore(subscribeToScreen, isScreenPlayable);
