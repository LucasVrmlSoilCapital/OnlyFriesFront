import { act, screen } from "@testing-library/react";

// Le code du jeu, déjà en cache, arrive en quelques tâches du navigateur : ce délai les laisse toutes passer.
const GAME_CODE_ARRIVAL_MS = 100;
// L'indicateur de chargement reste au moins une demi-seconde : cette attente laisse de la marge à une machine chargée.
const GAME_OPENING_TIMEOUT_MS = 3000;

export const waitForGameCode = () => act(() => new Promise((resolve) => setTimeout(resolve, GAME_CODE_ARRIVAL_MS)));

/** Le bouton Jouer, une fois l'indicateur de chargement parti. */
// eslint-disable-next-line local/no-untranslated-text -- the text a test looks for
export const findPlayButton = () => screen.findByRole("button", { name: "Play" }, { timeout: GAME_OPENING_TIMEOUT_MS });
