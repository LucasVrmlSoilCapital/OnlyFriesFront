import { useSyncExternalStore } from "react";

// The game is played with the keyboard and the mouse, on a wide screen: not on a phone.
const PLAYABLE_SCREEN_QUERY = "(pointer: fine) and (min-width: 1024px)";

const subscribeToScreen = (onChange: () => void) => {
  const screen = window.matchMedia(PLAYABLE_SCREEN_QUERY);
  screen.addEventListener("change", onChange);

  return () => screen.removeEventListener("change", onChange);
};

const isScreenPlayable = () => window.matchMedia(PLAYABLE_SCREEN_QUERY).matches;

export const useCanPlayGame = (): boolean => useSyncExternalStore(subscribeToScreen, isScreenPlayable);
