import { act, screen } from "@testing-library/react";

// The game code, already cached, arrives in a few browser tasks: this delay lets them all run.
const GAME_CODE_ARRIVAL_MS = 100;
// The loading indicator stays at least half a second: this wait leaves margin to a loaded machine.
const GAME_OPENING_TIMEOUT_MS = 3000;

export const waitForGameCode = () => act(() => new Promise((resolve) => setTimeout(resolve, GAME_CODE_ARRIVAL_MS)));

/** The Play button, once the loading indicator is gone. */
// eslint-disable-next-line local/no-untranslated-text -- the text a test looks for
export const findPlayButton = () => screen.findByRole("button", { name: "Play" }, { timeout: GAME_OPENING_TIMEOUT_MS });
