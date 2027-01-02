import { act, fireEvent, render, screen } from "@testing-library/react";
import * as drawing from "./draw/drawScene";
import { installFakeCanvas } from "./draw/fakeCanvas";
import { GameLauncher } from "./GameLauncher";
import { createFakeAudio, FakeAudio } from "./sound/fakeAudio";
import { runTestsInFrench } from "../../testLanguage";

let mockAudio: FakeAudio;
vi.mock("./sound/webAudio", () => ({ openWebAudio: () => mockAudio.open() }));
vi.mock("../../api/gameScores", () => ({
  getSessionPodium: () => Promise.resolve([]),
  requestGameToken: vi.fn(),
  sendGameScore: vi.fn(),
}));

// Charge d'avance le vrai code du jeu : son chargement ne compte pas dans les durées des tests.
await vi.importActual("./GameWindow");
await vi.importActual("./draw/gameArt");

const FRAME_MS = 16;
let giveFont: () => void;

// Fait avancer les horloges et les images du navigateur.
const advance = (milliseconds: number) => act(() => vi.advanceTimersByTimeAsync(milliseconds));

const openGame = () => {
  render(<GameLauncher sessionCode="OPEN01" />);
  fireEvent.click(screen.getByRole("button", { name: "Jouer en attendant" }));
};

const loader = () => screen.queryByRole("status", { name: "Chargement" });
const playButton = () => screen.queryByRole("button", { name: "Jouer" });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  mockAudio = createFakeAudio();
  installFakeCanvas();
  window.matchMedia = () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList;
  const font = new Promise<FontFace[]>((resolve) => {
    giveFont = () => resolve([]);
  });
  Object.defineProperty(document, "fonts", { configurable: true, value: { check: () => true, load: () => font } });
});

afterEach(() => vi.useRealTimers());

runTestsInFrench();

describe("opening the game", () => {
  // La préparation occupe le navigateur : commencée trop tôt, elle empêcherait de peindre l'indicateur.
  test("nothing is prepared before the loader has been painted", async () => {
    const startBackdrop = vi.spyOn(drawing, "startBackdrop");
    openGame();
    giveFont();

    await advance(FRAME_MS - 1);
    expect(startBackdrop).not.toHaveBeenCalled();
    await advance(4 * FRAME_MS);

    expect(startBackdrop).toHaveBeenCalled();
  });

  test("the loader stays half a second even when the game is ready sooner", async () => {
    openGame();
    giveFont();

    await advance(500 - FRAME_MS);
    expect(loader()).toBeInTheDocument();
    expect(playButton()).not.toBeInTheDocument();
    await advance(20 * FRAME_MS);

    expect(loader()).not.toBeInTheDocument();
    expect(playButton()).toHaveFocus();
  });

  test("the game waits for the font of its boards, however long it takes", async () => {
    const startBackdrop = vi.spyOn(drawing, "startBackdrop");
    openGame();

    await advance(3000);
    expect(loader()).toBeInTheDocument();
    expect(startBackdrop).not.toHaveBeenCalled();
    giveFont();
    await advance(1000);

    expect(playButton()).toBeInTheDocument();
  });

  test("the sound is ready while the loader still shows", async () => {
    openGame();
    giveFont();

    await advance(300);

    expect(loader()).toBeInTheDocument();
    expect(mockAudio.state).toMatchObject({ isOpen: true, isMusicPlaying: false });
  });

  test("the decor is built once for the whole opening", async () => {
    const startBackdrop = vi.spyOn(drawing, "startBackdrop");
    openGame();
    giveFont();

    await advance(1000);

    expect(startBackdrop).toHaveBeenCalledTimes(1);
  });

  test("the close button of the loader closes the game while it is warming up", async () => {
    openGame();
    giveFont();
    await advance(200);

    fireEvent.click(screen.getByRole("button", { name: "Fermer le jeu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Escape closes the game while it is warming up under the loader", async () => {
    openGame();
    giveFont();
    await advance(200);

    fireEvent.keyDown(document.body, { key: "Escape" });
    await advance(1000);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockAudio.state.isOpen).toBe(false);
  });
});
