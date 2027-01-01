import { act } from "@testing-library/react";

// Le code du jeu, déjà en cache, arrive en quelques tâches du navigateur : ce délai les laisse toutes passer.
const GAME_CODE_ARRIVAL_MS = 100;

export const waitForGameCode = () => act(() => new Promise((resolve) => setTimeout(resolve, GAME_CODE_ARRIVAL_MS)));
