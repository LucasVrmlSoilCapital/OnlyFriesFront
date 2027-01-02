import { useState } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { getFullScoreboard, getSessionPodium, requestGameToken, sendGameScore } from "../../api/gameScores";
import { ScoreRefusedError } from "../../api/scoreRefusedError";
import { GameLauncher } from "./GameLauncher";
import { GameWindow } from "./GameWindow";
import { renderIn } from "../../testLanguage";
import { createFakeAudio, FakeAudio } from "./sound/fakeAudio";
import { findPlayButton, waitForGameCode } from "./testGameCode";
import { drawnLayersOf, pictureOf } from "../design/testPictureLayers";

let mockAudio: FakeAudio;
vi.mock("./sound/webAudio", () => ({ openWebAudio: () => mockAudio.open() }));
vi.mock("../../api/gameScores", () => ({
  getFullScoreboard: vi.fn(),
  getSessionPodium: vi.fn(),
  requestGameToken: vi.fn(),
  sendGameScore: vi.fn(),
}));

const scoreboards = {
  session: [
    { rank: 1, name: "Grace Hopper", accessoryIds: [], score: 900, isMe: false },
    { rank: 2, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true },
  ],
  allTime: [
    { rank: 1, name: "alan@example.com", accessoryIds: [], score: 5000, isMe: false },
    { rank: 8, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true },
  ],
};

beforeEach(() => {
  mockAudio = createFakeAudio();
  vi.mocked(getSessionPodium).mockReset().mockResolvedValue([]);
  vi.mocked(requestGameToken).mockReset().mockResolvedValue("token-1");
  vi.mocked(sendGameScore).mockReset().mockResolvedValue(scoreboards);
  // No answer: only the tests of the full scoreboard give one.
  vi.mocked(getFullScoreboard).mockReset().mockReturnValue(new Promise(() => {}));
});

// jsdom does not draw: the stage is replaced by a fake game that the test moves forward.
// Each mounted stage gets a number: a new game is recognized by a new stage.
let mockStageCount = 0;
const mockWoundedBoss = { kind: "sprout", health: 45, maxHealth: 60 };
const mockWoundedBossAlone = [mockWoundedBoss];
const mockWoundedDuo = [mockWoundedBoss, { kind: "endive", health: 70, maxHealth: 144 }];
const mockNoUpgrades = { multiShot: 0, blast: 0, sprint: 0, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 };
// The ref to the kept drawings that each mounted stage receives.
let mockArtRefs: unknown[] = [];
const mockBigPotOnly = { ...mockNoUpgrades, bigPot: 1 };
const mockSaltOnly = { ...mockNoUpgrades, salt: 1 };
const mockBigPotAndSalt = { ...mockBigPotOnly, salt: 1 };
const mockDoubleSauceOnly = { ...mockNoUpgrades, doubleSauce: 1 };
const mockPickleOnly = { ...mockNoUpgrades, pickle: 1 };
const mockTartareOnly = { ...mockNoUpgrades, tartare: 1 };
const mockPiliPiliOnly = { ...mockNoUpgrades, piliPili: 1 };
const mockPicAFritesOnly = { ...mockNoUpgrades, picAFrites: 1, fricadelle: 0 };
const mockFricadelleAndPotUpgrades = { ...mockNoUpgrades, fricadelle: 1, multiShot: 1, bigPot: 1, salt: 1 };
const mockFricadelleSpeciale = { ...mockNoUpgrades, fricadelle: 1, fricadelleSpeciale: 1 };
const mockPicAFritesSaltAndBigPot = { ...mockPicAFritesOnly, salt: 1, bigPot: 1 };
const mockForkPush = { ...mockNoUpgrades, picAFrites: 1, forkPush: 1 };
const mockBoostsAtWork = [
  { kind: "mayo", secondsLeft: 6 },
  { kind: "samurai", secondsLeft: 4 },
];
vi.mock("./GameStage", () => ({
  GameStage: ({
    isStarted,
    onStats,
    onGameOver,
    onEvents,
    onQuit,
    children,
    artRef,
  }: {
    artRef?: object;
    onQuit: () => void;
    children: import("react").ReactNode;
    onEvents: (events: object[]) => void;
    isStarted: boolean;
    onStats: (stats: object) => void;
    onGameOver: (score: number) => void;
  }) => {
    const [stageNumber] = useState(() => {
      mockArtRefs.push(artRef);

      return ++mockStageCount;
    });

    return (
    <div>
      <p>{isStarted ? "partie en cours" : "partie en attente"}</p>
      <p>scène {stageNumber}</p>
      <div data-testid="on-drawing">{children}</div>
      <button onClick={() => onStats({ vitamins: 35, score: 120, wave: 3, burgers: 2, boosts: [], bosses: [], sprintPercent: 60, upgrades: mockNoUpgrades })}>
        jouer un moment
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: mockBoostsAtWork, bosses: [], upgrades: mockNoUpgrades })}>
        ramasser les sauces
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 5, burgers: 2, boosts: [], bosses: mockWoundedBossAlone, upgrades: mockNoUpgrades })}>
        affronter le boss
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 5, burgers: 2, boosts: [], bosses: mockWoundedBossAlone, upgrades: mockPickleOnly, pickleReturnSeconds: 0 })}>
        affronter le boss avec le cornichon
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 15, burgers: 2, boosts: [], bosses: mockWoundedDuo, upgrades: mockNoUpgrades })}>
        affronter le duo
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], isAutoShootingOn: true, upgrades: mockNoUpgrades })}>
        allumer le tir automatique
      </button>
      <button
        onClick={() => {
          onEvents([{ type: "gameOver", score: 840 }]);
          onGameOver(840);
        }}
      >
        perdre à 840
      </button>
      <button onClick={() => onEvents([{ type: "playerHit", damage: 10 }])}>prendre un coup</button>
      <button onClick={onQuit}>quitter depuis la pause</button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 11, burgers: 2, boosts: [], bosses: [], upgrades: { multiShot: 1, blast: 2, sprint: 0, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 } })}>
        améliorer la mascotte
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 24, reloadPercent: null, upgrades: mockPickleOnly, pickleReturnSeconds: 0 })}>
        prendre le cornichon
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 24, reloadPercent: null, upgrades: mockPickleOnly, pickleReturnSeconds: 12 })}>
        user le cornichon
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 24, reloadPercent: null, upgrades: mockTartareOnly, pickleReturnSeconds: 0 })}>
        prendre le tartare
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 24, reloadPercent: null, upgrades: mockPiliPiliOnly, pickleReturnSeconds: 0 })}>
        prendre le pili-pili
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 6, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockPicAFritesOnly, pickleReturnSeconds: 0 })}>
        prendre le pic à frites
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 6, burgers: 2, boosts: [], bosses: [], shotsLeft: 24, reloadPercent: null, upgrades: mockPicAFritesOnly, pickleReturnSeconds: 0 })}>
        remplir le paquet de fourchettes
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 6, burgers: 2, boosts: [], bosses: [], shotsLeft: 12, reloadPercent: null, upgrades: mockPicAFritesOnly, pickleReturnSeconds: 0 })}>
        vider la moitié du paquet de fourchettes
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 6, burgers: 2, boosts: [], bosses: [], shotsLeft: 6, reloadPercent: 50, upgrades: mockPicAFritesOnly, pickleReturnSeconds: 0 })}>
        recharger le paquet de fourchettes à moitié
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 6, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockFricadelleAndPotUpgrades, pickleReturnSeconds: 0 })}>
        prendre la fricadelle
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 11, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockFricadelleSpeciale, pickleReturnSeconds: 0 })}>
        prendre la fricadelle spéciale
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 11, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockForkPush, pickleReturnSeconds: 0 })}>
        prendre le coup de fourchette
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 11, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockPicAFritesSaltAndBigPot, pickleReturnSeconds: 0 })}>
        saler le grand paquet de fourchettes
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockNoUpgrades })}>
        tirer six fois
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 18, reloadPercent: null, upgrades: mockBigPotOnly })}>
        tirer dix-huit fois avec le grand pot
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 8, reloadPercent: null, upgrades: mockSaltOnly })}>
        tirer huit fois avec le sel
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 12, reloadPercent: null, upgrades: mockBigPotAndSalt })}>
        tirer douze fois avec le grand pot salé
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: mockBoostsAtWork, bosses: [], upgrades: mockDoubleSauceOnly })}>
        ramasser les sauces avec la double sauce
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 6, reloadPercent: 50, upgrades: mockNoUpgrades })}>
        recharger à moitié
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 7, reloadPercent: null, upgrades: mockNoUpgrades })}>
        garder sept tirs
      </button>
      <button onClick={() => onStats({ vitamins: 0, score: 0, wave: 1, burgers: 2, boosts: [], bosses: [], shotsLeft: 6, reloadPercent: null, upgrades: mockNoUpgrades })}>
        garder six tirs
      </button>
    </div>
    );
  },
}));

const BEST_SCORE_KEY = "onlyfries.game.bestScore";

const loseAt840 = () => {
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
};

// A screen whose width the test changes: it tells its listeners, like the browser does.
const givenResizableScreen = () => {
  let isPlayable = true;
  const listeners = new Set<() => void>();
  window.matchMedia = () =>
    ({
      get matches() {
        return isPlayable;
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }) as unknown as MediaQueryList;

  return {
    narrow: () => {
      isPlayable = false;
      act(() => listeners.forEach((listener) => listener()));
    },
  };
};


describe("GameLauncher", () => {
  beforeEach(() => {
    givenResizableScreen();
    mockStageCount = 0;
  });

  test("the intro of the game calls the mascot Bintje", () => {
    render(<GameLauncher sessionCode="OPEN01" />);

    expect(screen.getByText("The vegetables are attacking the friterie. Bintje needs you.")).toBeInTheDocument();
  });

  test("a click on the button shows the window with a loader at once, before the game is there", () => {
    render(<GameLauncher sessionCode="OPEN01" />);

    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    const gameWindow = screen.getByRole("dialog", { name: "Fries versus vegetables" });
    expect(within(gameWindow).getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  });

  // In some browsers a click does not give the button the focus. Neither does it in jsdom.
  test("closing the game window gives the focus back to its button", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    const button = screen.getByRole("button", { name: "Play while you wait" });
    fireEvent.click(button);

    await findPlayButton();

    fireEvent.click(screen.getByRole("button", { name: "Close the game" }));

    expect(button).toHaveFocus();
  });

  test("a game opened from the button is a game of the session", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    fireEvent.click(await findPlayButton());

    expect(requestGameToken).toHaveBeenCalledWith("OPEN01");
  });

  test("narrowing the window during a game keeps the game open", async () => {
    const screenSize = givenResizableScreen();
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));
    fireEvent.click(await findPlayButton());

    screenSize.narrow();

    expect(screen.getByText("partie en cours")).toBeInTheDocument();
    expect(screen.getByText("scène 1")).toBeInTheDocument();
  });

  test("Escape closes the game window even when the focus left it", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));
    await findPlayButton();

    fireEvent.keyDown(document.body, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("the button opens the game window, and the close button closes it", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);

    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));
    await findPlayButton();

    fireEvent.click(screen.getByRole("button", { name: "Close the game" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Escape closes the game window", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    await findPlayButton();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("partie en attente")).not.toBeInTheDocument();
  });
});

describe("the game window during its loading", () => {
  beforeEach(() => {
    givenResizableScreen();
    mockStageCount = 0;
  });

  test("the close button closes it, and the game does not open after", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    fireEvent.click(screen.getByRole("button", { name: "Close the game" }));
    await waitForGameCode();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockStageCount).toBe(0);
  });

  test("Escape closes it", async () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitForGameCode();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("Tab keeps the focus in the window during the loading", () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    const closeButton = screen.getByRole("button", { name: "Close the game" });
    closeButton.focus();

    const isTabLeftToBrowser = fireEvent.keyDown(closeButton, { key: "Tab" });

    expect(isTabLeftToBrowser).toBe(false);
  });

  test("the focus is in the window during the loading", () => {
    render(<GameLauncher sessionCode="OPEN01" />);

    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  test("closing during the loading gives the focus back to the button", () => {
    render(<GameLauncher sessionCode="OPEN01" />);
    const button = screen.getByRole("button", { name: "Play while you wait" });
    button.focus();
    fireEvent.click(button);

    fireEvent.click(screen.getByRole("button", { name: "Close the game" }));

    expect(button).toHaveFocus();
  });

  // The tests do not load Tailwind: the classes are the only sign of what covers the dark frame.
  test("the loader sits on a light cover over the whole dark frame", () => {
    render(<GameLauncher sessionCode="OPEN01" />);

    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    expect(screen.getByTestId("game-frame").firstElementChild).toHaveClass("absolute", "inset-0", "bg-block");
  });
});

describe("the podium of the session", () => {
  beforeEach(() => givenResizableScreen());

  const receivePodiumAnswer = () =>
    act(async () => {
      await vi.mocked(getSessionPodium).mock.results[0].value.catch(() => {});
    });

  test("the block shows the best scores of the session with their names, before any game", async () => {
    vi.mocked(getSessionPodium).mockResolvedValue([
      { rank: 1, name: "Grace Hopper", accessoryIds: [], score: 900, isMe: false },
      { rank: 2, name: null, accessoryIds: [], score: 700, isMe: false },
    ]);

    render(<GameLauncher sessionCode="OPEN01" />);

    const podium = await screen.findByRole("region", { name: "Session podium" });
    const [first, second] = within(podium).getAllByRole("listitem");
    expect(first).toHaveTextContent("1. Grace Hopper900");
    expect(second).toHaveTextContent("2. Anonymous700");
    expect(getSessionPodium).toHaveBeenCalledWith("OPEN01");
  });

  test("each line of the podium shows the picture of its person", async () => {
    vi.mocked(getSessionPodium).mockResolvedValue([
      { rank: 1, name: "Grace Hopper", accessoryIds: ["crown"], score: 900, isMe: false },
      { rank: 2, name: "Ada Lovelace", accessoryIds: [], score: 700, isMe: false },
    ]);

    render(<GameLauncher sessionCode="OPEN01" />);

    const podium = await screen.findByRole("region", { name: "Session podium" });
    const [first, second] = within(podium).getAllByRole("listitem");
    expect(drawnLayersOf(first)).toEqual(["layer-head", "layer-crown"]);
    expect(drawnLayersOf(second)).toEqual(["layer-head"]);
  });

  test("the pictures of the podium are 40px", async () => {
    vi.mocked(getSessionPodium).mockResolvedValue([{ rank: 1, name: "Grace Hopper", accessoryIds: [], score: 900, isMe: false }]);

    render(<GameLauncher sessionCode="OPEN01" />);

    const podium = await screen.findByRole("region", { name: "Session podium" });
    expect(pictureOf(within(podium).getByRole("listitem"))).toHaveClass("h-10", "w-10");
  });

  test("a line of the podium has 8px above and below its picture", async () => {
    vi.mocked(getSessionPodium).mockResolvedValue([{ rank: 1, name: "Grace Hopper", accessoryIds: [], score: 900, isMe: false }]);

    render(<GameLauncher sessionCode="OPEN01" />);

    const podium = await screen.findByRole("region", { name: "Session podium" });
    expect(within(podium).getByRole("listitem")).toHaveClass("py-tight");
  });

  test("closing the game shows the podium with the scores made while it was open", async () => {
    vi
      .mocked(getSessionPodium)
      .mockResolvedValueOnce([])
      .mockResolvedValue([{ rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true }]);

    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));

    await findPlayButton();

    fireEvent.click(screen.getByRole("button", { name: "Close the game" }));

    const podium = await screen.findByRole("region", { name: "Session podium" });
    expect(podium).toHaveTextContent("1. Ada Lovelace (you)840");
  });

  test("no podium shows when nobody played in the session", async () => {
    vi.mocked(getSessionPodium).mockResolvedValue([]);

    render(<GameLauncher sessionCode="OPEN01" />);
    await receivePodiumAnswer();

    expect(screen.queryByRole("region", { name: "Session podium" })).not.toBeInTheDocument();
  });

  test("when the podium cannot be read, the block offers the game without it", async () => {
    vi.mocked(getSessionPodium).mockRejectedValue(new Error("boom"));

    render(<GameLauncher sessionCode="OPEN01" />);
    await receivePodiumAnswer();

    expect(screen.getByRole("button", { name: "Play while you wait" })).toBeEnabled();
    expect(screen.queryByRole("region", { name: "Session podium" })).not.toBeInTheDocument();
  });
});

describe("GameWindow", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => Reflect.deleteProperty(navigator, "keyboard"));

  const givenKeyboardLayout = (letters: Record<string, string>) => {
    const keyboard = { getLayoutMap: () => Promise.resolve(new Map(Object.entries(letters))) };
    Object.defineProperty(navigator, "keyboard", { configurable: true, value: keyboard });
  };

  test("the start screen names the controls, and the game waits", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    const dialog = screen.getByRole("dialog", { name: "Fries versus vegetables" });
    expect(dialog).toHaveTextContent("Arrows or ZQSD or WASD: move");
    expect(dialog).toHaveTextContent("Mouse: aim");
    expect(dialog).toHaveTextContent("Click: shoot ketchup");
    expect(dialog).toHaveTextContent("Right click or space bar: throw a burger");
    expect(dialog).toHaveTextContent("E: auto-fire, to play without a mouse");
    expect(dialog).toHaveTextContent("Hold Shift: sprint");
    expect(dialog).toHaveTextContent("Esc: pause");
    expect(screen.getByText("partie en attente")).toBeInTheDocument();
  });

  test("the help names ZQSD for a player whose keyboard has those letters on the move keys", async () => {
    givenKeyboardLayout({ KeyW: "z", KeyA: "q", KeyS: "s", KeyD: "d" });

    render(<GameWindow onClose={vi.fn()} />);

    expect(await screen.findByText("Arrows or ZQSD: move")).toBeInTheDocument();
  });

  test("the help names WASD for a player whose keyboard has those letters on the move keys", async () => {
    givenKeyboardLayout({ KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d" });

    render(<GameWindow onClose={vi.fn()} />);

    expect(await screen.findByText("Arrows or WASD: move")).toBeInTheDocument();
  });

  test("the help names ZQSD and WASD when the keyboard has neither on the move keys", async () => {
    givenKeyboardLayout({ KeyW: ",", KeyA: "a", KeyS: "o", KeyD: "e" });

    await act(async () => {
      render(<GameWindow onClose={vi.fn()} />);
    });

    expect(screen.getByText("Arrows or ZQSD or WASD: move")).toBeInTheDocument();
  });

  test("the help is in French for a French player", async () => {
    givenKeyboardLayout({ KeyW: "z", KeyA: "q", KeyS: "s", KeyD: "d" });

    renderIn("fr", <GameWindow onClose={vi.fn()} />);

    expect(await screen.findByText("Flèches ou ZQSD\u00a0: se déplacer", { normalizer: (text) => text })).toBeInTheDocument();
  });

  test("the start screen names the key that reloads the pot", () => {
    render(<GameWindow onClose={vi.fn()} />);

    const dialog = screen.getByRole("dialog");

    expect(dialog).toHaveTextContent("R: refill the ketchup pot");
  });

  test("the room the drawing leaves around it is dark", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    const gameFrame = screen.getByTestId("game-frame");

    expect(gameFrame).toHaveClass("bg-ink");
    expect(gameFrame).not.toHaveAttribute("style");
  });

  test("one click on Jouer starts the game", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(screen.getByText("partie en cours")).toBeInTheDocument();
    expect(screen.queryByText("Mouse: aim")).not.toBeInTheDocument();
  });

  test("during a game, a right click opens no browser menu, on the drawing, around it or on the bar above", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    const opensMenuOnDrawing = fireEvent.contextMenu(screen.getByText("partie en cours"));
    const opensMenuAroundDrawing = fireEvent.contextMenu(screen.getByTestId("game-frame"));
    const opensMenuOnBar = fireEvent.contextMenu(screen.getByRole("heading", { name: "Fries versus vegetables" }));

    expect([opensMenuOnDrawing, opensMenuAroundDrawing, opensMenuOnBar]).toEqual([false, false, false]);
  });

  test("outside a game, a right click opens the browser's menu as on any page", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    const opensMenuBeforeGame = fireEvent.contextMenu(screen.getByRole("dialog"));

    loseAt840();
    const opensMenuAfterGame = fireEvent.contextMenu(screen.getByRole("dialog"));

    expect([opensMenuBeforeGame, opensMenuAfterGame]).toEqual([true, true]);
  });

  test("a game shows the vitamin bar, the cholesterol score, the wave and the burgers held", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "jouer un moment" }));

    expect(screen.getByRole("meter", { name: "Vitamins" })).toHaveAttribute("aria-valuenow", "35");
    expect(screen.getByTestId("game-score")).toHaveTextContent("Cholesterol 120");
    expect(screen.getByTestId("game-wave")).toHaveTextContent("Wave 3");
    expect(screen.getByTestId("game-burgers")).toHaveTextContent("Burgers 2");
  });

  test("a game shows what is left of the sprint gauge", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "jouer un moment" }));

    expect(screen.getByRole("meter", { name: "Sprint" })).toHaveAttribute("aria-valuenow", "60");
  });

  test("the screen says when automatic shooting is on", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.queryByText("Auto-fire (E)")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "allumer le tir automatique" }));

    expect(screen.getByText("Auto-fire (E)")).toBeInTheDocument();
  });

  test("an active sauce shows its effect and the seconds it has left", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "ramasser les sauces" }));

    const [mayo, samurai] = screen.getAllByTestId("game-boost");
    expect(mayo).toHaveTextContent("Mayonnaise: veggies slowed 6 s");
    expect(samurai).toHaveTextContent("Samurai: rapid fire 4 s");
  });

  test("a game shows the ketchup left as the level of a pot, with the number of shots above it", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "tirer six fois" }));

    const meter = screen.getByRole("meter", { name: "Ketchup" });
    expect(meter).toHaveAttribute("aria-valuenow", "18");
    expect(meter).toHaveAttribute("aria-valuemax", "24");
    expect(screen.getByTestId("magazine")).toHaveTextContent("18");
    expect(screen.getByTestId("ketchup-level")).toHaveStyle({ transform: "scaleY(0.75)" });
  });

  test("a pack of forks takes the place of the pot once she holds the Pic à frites", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le pic à frites" }));

    expect(screen.getByRole("meter", { name: "Fry fork" })).toHaveAttribute("aria-valuenow", "18");
    expect(screen.getAllByTestId("fork-in-pack")).not.toHaveLength(0);
    expect(screen.queryByTestId("ketchup-level")).not.toBeInTheDocument();
  });

  test("a full pack holds 6 forks", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "remplir le paquet de fourchettes" }));

    expect(screen.getAllByTestId("fork-in-pack")).toHaveLength(6);
  });

  test("a half empty pack holds half of its forks", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "vider la moitié du paquet de fourchettes" }));

    expect(screen.getAllByTestId("fork-in-pack")).toHaveLength(3);
  });

  test("during a reload the pack fills up from the forks left", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "recharger le paquet de fourchettes à moitié" }));

    // From 6 shots out of 24, half of the way to the full pack: a bit less than 4 forks out of 6, so 4.
    expect(screen.getAllByTestId("fork-in-pack")).toHaveLength(4);
    expect(screen.getByTestId("magazine")).toHaveTextContent("Refilling…");
  });

  test("during a reload the pot fills up from the shots left, and says it reloads", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "recharger à moitié" }));

    expect(screen.getByTestId("magazine")).toHaveTextContent("Refilling…");
    expect(screen.getByRole("meter", { name: "Ketchup" })).toHaveAttribute("aria-valuetext", "Refilling");
    // From 6 shots out of 24, half of the way to the full pot.
    expect(screen.getByTestId("ketchup-level")).toHaveStyle({ transform: "scaleY(0.625)" });
  });

  test("the pot pulses from 6 shots left, and not before", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    const pulse = "motion-safe:animate-magazine-low";

    fireEvent.click(screen.getByRole("button", { name: "garder sept tirs" }));

    expect(screen.getByTestId("magazine")).not.toHaveClass(pulse);

    fireEvent.click(screen.getByRole("button", { name: "garder six tirs" }));

    expect(screen.getByTestId("magazine")).toHaveClass(pulse);
  });

  test("a pot that reloads does not pulse, even with few shots left", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "recharger à moitié" }));

    expect(screen.getByTestId("magazine")).not.toHaveClass("motion-safe:animate-magazine-low");
  });

  test("the pot of ketchup is laid on the drawing", () => {
    render(<GameWindow onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(screen.getByTestId("on-drawing")).toContainElement(screen.getByTestId("magazine"));
  });

  test("the pot of ketchup holds 36 shots with the big pot", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "tirer dix-huit fois avec le grand pot" }));

    expect(screen.getByRole("meter", { name: "Ketchup" })).toHaveAttribute("aria-valuemax", "36");
    expect(screen.getByTestId("ketchup-level")).toHaveStyle({ transform: "scaleY(0.5)" });
  });

  test("the big pot held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "tirer dix-huit fois avec le grand pot" }));

    const [bigPotItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(bigPotItem).toHaveTextContent("Big pot: 36 shots, but refills in 1.5 s");
  });

  test("the salt held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "tirer huit fois avec le sel" }));

    const [saltItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(saltItem).toHaveTextContent("Salt: 2 damage per squirt, but 16 shots per pot");
  });

  test("the big pot and the salt, held together, both say the pot holds 24 shots", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "tirer douze fois avec le grand pot salé" }));

    const [bigPotItem, saltItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(bigPotItem).toHaveTextContent("Big pot: 24 shots, but refills in 1.5 s");
    expect(saltItem).toHaveTextContent("Salt: 2 damage per squirt, but 24 shots per pot");
  });

  test("the active sauces are laid on the drawing", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "ramasser les sauces" }));

    const [mayo] = screen.getAllByTestId("game-boost");
    expect(screen.getByTestId("on-drawing")).toContainElement(mayo);
  });

  test("the gauge of a sauce with 6 s left is half full with the double sauce", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "ramasser les sauces avec la double sauce" }));

    const [mayo] = screen.getAllByTestId("game-boost");
    expect(mayo.lastChild).toHaveStyle({ width: "50%" });
  });

  test("the double sauce held says what it gives", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "ramasser les sauces avec la double sauce" }));

    const [doubleSauceItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(doubleSauceItem).toHaveTextContent("Double sauce: 12 s mayo and samurai");
  });

  test("the pickle held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le cornichon" }));

    const [pickleItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(pickleItem).toHaveTextContent("Pickle: takes a hit, but needs 20 s to come back");
  });

  test("the tartare held says what it gives", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le tartare" }));

    const [tartareItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(tartareItem).toHaveTextContent("Tartare: 3 s puddles that slow the vegetables");
  });

  test("the pili-pili held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le pili-pili" }));

    const [piliPiliItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(piliPiliItem).toHaveTextContent("Pili-pili: sprinting burns the vegetables, but the gauge refills in 9 s");
  });

  test("the Pic à frites held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le pic à frites" }));

    const [picAFritesItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(picAFritesItem).toHaveTextContent("Fry fork: goes through the vegetables, but fires 2 times less often");
  });

  test("with the Pic à frites, the salt and the big pot held speak of forks and of their pack", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "saler le grand paquet de fourchettes" }));

    const items = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Big pack: 24 shots, but refills in 1.5 s",
      "Salt: 2 damage per fork, but 24 shots per pack",
      "Fry fork: goes through the vegetables, but fires 2 times less often",
    ]);
  });

  test("the screen shows the Fricadelle in place of the pot once she holds it", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre la fricadelle" }));

    expect(screen.getByRole("img", { name: "Fricadelle" })).toBeInTheDocument();
    expect(screen.queryByTestId("magazine")).not.toBeInTheDocument();
  });

  test("the Fricadelle held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre la fricadelle" }));

    const items = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toContain("Fricadelle: 4 damage out and 4 back, but one throw at a time");
  });

  test("the cards of the pot held with the Fricadelle say they do nothing", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre la fricadelle" }));

    const items = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Double shot: no effect with the Fricadelle",
      "Big pot: no effect with the Fricadelle",
      "Salt: no effect with the Fricadelle",
      "Fricadelle: 4 damage out and 4 back, but one throw at a time",
    ]);
  });

  test("the Fricadelle spéciale held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre la fricadelle spéciale" }));

    const items = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toContain("Special Fricadelle: bursts at the end of its flight, but comes back more slowly");
  });

  test("the Coup de fourchette held says what it gives and what it costs", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre le coup de fourchette" }));

    const items = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toContain("Fork push: pushes the vegetables back, but fires even less often");
  });

  test("a used pickle shows when it comes back", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "user le cornichon" }));

    const [pickleItem] = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(pickleItem).toHaveTextContent("Pickle: back in 12 s");
  });

  test("the upgrades held are laid on the drawing", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "améliorer la mascotte" }));

    expect(screen.getByTestId("on-drawing")).toContainElement(screen.getByRole("list", { name: "Upgrades" }));
  });

  test("while a boss fights, the upgrades held stay above its life bar", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "affronter le boss avec le cornichon" }));

    expect(screen.getByRole("list", { name: "Upgrades" })).toHaveClass("bottom-20");
  });

  test("the bosses' life bars are laid on the drawing", () => {
    render(<GameWindow onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "affronter le boss" }));

    expect(screen.getByTestId("on-drawing")).toContainElement(screen.getByRole("meter", { name: "King Sprout" }));
  });

  test("no pot of ketchup shows outside a game", () => {
    render(<GameWindow onClose={vi.fn()} />);
    expect(screen.queryByTestId("magazine")).not.toBeInTheDocument();

    loseAt840();

    expect(screen.queryByTestId("magazine")).not.toBeInTheDocument();
  });

  test("the boss has its own life bar while it stands", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "affronter le boss" }));

    const bar = screen.getByRole("meter", { name: "King Sprout" });
    expect(bar).toHaveAttribute("aria-valuenow", "45");
    expect(bar).toHaveAttribute("aria-valuemax", "60");
  });

  test("each boss of the duo has its own life bar", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "affronter le duo" }));

    expect(screen.getByRole("meter", { name: "King Sprout" })).toHaveAttribute("aria-valuenow", "45");
    expect(screen.getByRole("meter", { name: "Baron Chicory" })).toHaveAttribute("aria-valuenow", "70");
  });

  test("a game shows the upgrades the player holds, with the level of an upgrade picked twice", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "améliorer la mascotte" }));

    const held = within(screen.getByRole("list", { name: "Upgrades" })).getAllByRole("listitem");
    expect(held.map((item) => item.textContent)).toEqual(["Double shot", "Mega burger ×2"]);
  });

  test("during a game, Escape leaves the window open", () => {
    const onClose = vi.fn();
    render(<GameWindow sessionCode="OPEN01" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
  });

  test("on the end screen, Escape closes the window", () => {
    const onClose = vi.fn();
    render(<GameWindow sessionCode="OPEN01" onClose={onClose} />);
    loseAt840();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });

  test("quitting the game from the pause screen closes the window", () => {
    const onClose = vi.fn();
    render(<GameWindow sessionCode="OPEN01" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "quitter depuis la pause" }));

    expect(onClose).toHaveBeenCalled();
  });

  test("the end screen names the score as cholesterol, between the title and the diagnosis", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    const endScreen = screen.getByTestId("game-end-screen");
    expect(endScreen).toHaveTextContent("Vitamin overdose!Cholesterol840Bit of fat, under watch");
    expect(within(endScreen).getByText("Cholesterol")).not.toHaveClass("sr-only");
  });

  test("the end screen says the vegetables won", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    const endScreen = screen.getByTestId("game-end-screen");
    expect(endScreen).toHaveTextContent("Vitamin overdose!");
    expect(endScreen).not.toHaveTextContent("Les légumes vous ont eu.");
    expect(endScreen).not.toHaveTextContent("you are healthy");
  });

  test("a better score becomes the best score kept in this browser", () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(localStorage.getItem(BEST_SCORE_KEY)).toBe("840");
  });

  test("Rejouer starts a new game on a new stage", () => {
    mockStageCount = 0;
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();

    fireEvent.click(screen.getByRole("button", { name: "Replay" }));

    expect(screen.queryByTestId("game-end-screen")).not.toBeInTheDocument();
    expect(screen.getByText("partie en cours")).toBeInTheDocument();
    expect(screen.getByText("scène 2")).toBeInTheDocument();
  });

  test("the new game of Rejouer is given what the first one drew", async () => {
    givenResizableScreen();
    mockArtRefs = [];
    render(<GameLauncher sessionCode="OPEN01" />);
    fireEvent.click(screen.getByRole("button", { name: "Play while you wait" }));
    await findPlayButton();
    loseAt840();

    fireEvent.click(screen.getByRole("button", { name: "Replay" }));

    expect(mockArtRefs).toHaveLength(2);
    expect(mockArtRefs[0]).toMatchObject({ current: expect.objectContaining({ pixelRatio: 1 }) });
    expect(mockArtRefs[1]).toBe(mockArtRefs[0]);
  });
});

describe("the scoreboards of the game window", () => {
  beforeEach(() => localStorage.clear());

  const linesOf = (boardName: string) =>
    within(screen.getByRole("region", { name: boardName })).getAllByRole("listitem");

  test("Jouer starts a scored game of the session, and does not wait for the backend", () => {
    vi.mocked(requestGameToken).mockReturnValue(new Promise(() => {}));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(requestGameToken).toHaveBeenCalledWith("OPEN01");
    expect(screen.getByText("partie en cours")).toBeInTheDocument();
  });

  test("the end screen sends the score and shows both scoreboards, the player's line marked", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("button", { name: "jouer un moment" }));

    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    await screen.findByRole("region", { name: "This session" });

    expect(sendGameScore).toHaveBeenCalledWith({ token: "token-1", score: 840, wave: 3 });
    const [first, mine] = linesOf("This session");
    expect(first).toHaveTextContent("1. Grace Hopper900");
    expect(first).not.toHaveAttribute("aria-current");
    expect(mine).toHaveTextContent("2. Ada Lovelace (you)840");
    expect(mine).toHaveAttribute("aria-current", "true");
    expect(linesOf("All time")[0]).toHaveTextContent("1. alan@example.com5000");
    expect(linesOf("All time")[1]).toHaveTextContent("8. Ada Lovelace (you)840");
  });

  test("each line of both scoreboards of the end screen shows the picture of its person", async () => {
    vi.mocked(sendGameScore).mockResolvedValue({
      session: [{ rank: 1, name: "Grace Hopper", accessoryIds: ["crown"], score: 900, isMe: false }],
      allTime: [{ rank: 1, name: "Alan Turing", accessoryIds: ["moustache"], score: 5000, isMe: false }],
    });
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    await screen.findByRole("region", { name: "This session" });

    expect(drawnLayersOf(linesOf("This session")[0])).toEqual(["layer-head", "layer-crown"]);
    expect(drawnLayersOf(linesOf("All time")[0])).toEqual(["layer-head", "layer-moustache"]);
  });

  test("the pictures of the end screen are 32px", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    await screen.findByRole("region", { name: "This session" });

    expect(pictureOf(linesOf("This session")[0])).toHaveClass("h-8", "w-8");
    expect(pictureOf(linesOf("All time")[0])).toHaveClass("h-8", "w-8");
  });

  test("a line of each end screen scoreboard has 8px above and below its picture", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    await screen.findByRole("region", { name: "This session" });

    expect(linesOf("This session")[0]).toHaveClass("py-tight");
    expect(linesOf("All time")[0]).toHaveClass("py-tight");
  });

  test("on the end screen, the player's own line stays visible without a scroll", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    await screen.findByRole("region", { name: "This session" });

    const [otherPlayerLine, ownLine] = linesOf("This session");
    const ownAllTimeLine = linesOf("All time")[1];
    expect(ownLine).toHaveClass("sticky", "bottom-0");
    expect(ownAllTimeLine).toHaveClass("sticky", "bottom-0");
    expect(otherPlayerLine).not.toHaveClass("sticky");
  });

  test("with the scoreboards shown, the end screen has no line for the best score of this browser", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "2000");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    expect(screen.getByTestId("game-end-screen")).not.toHaveTextContent("Best score");
  });

  test("a score that beats the player's best shows the new record badge", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    expect(screen.getByText("New record!")).toBeInTheDocument();
  });

  test("a score under the player's best of all time shows no badge, even as the best of this browser", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    vi.mocked(sendGameScore).mockResolvedValue({ session: [], allTime: [{ rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 3000, isMe: true }] });
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    expect(screen.queryByText("New record!")).not.toBeInTheDocument();
  });

  test("no badge shows while the score is being sent", () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    vi.mocked(sendGameScore).mockReturnValue(new Promise(() => {}));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(screen.queryByText("New record!")).not.toBeInTheDocument();
  });

  test("a score under the best of this browser shows no badge, even as the player's best of all time", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "2000");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    expect(screen.queryByText("New record!")).not.toBeInTheDocument();
  });

  test("with no scoreboard, a score that beats the best of this browser shows the badge", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    vi.mocked(sendGameScore).mockRejectedValue(new Error("boom"));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByText("The scoreboard is not available at the moment.");

    expect(screen.getByText("New record!")).toBeInTheDocument();
  });

  test("Rejouer sits under the scoreboards", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    const board = await screen.findByRole("region", { name: "All time" });

    const replayButton = screen.getByRole("button", { name: "Replay" });
    expect(board.compareDocumentPosition(replayButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("without a session code, Jouer starts a game with no session", () => {
    render(<GameWindow onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(requestGameToken).toHaveBeenCalledWith(undefined);
  });

  test("the end screen of a game with no session shows the all-time scoreboard alone", async () => {
    vi.mocked(sendGameScore).mockResolvedValue({ session: null, allTime: [{ rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true }] });
    render(<GameWindow onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "All time" });

    expect(linesOf("All time")[0]).toHaveTextContent("1. Ada Lovelace (you)840");
    expect(screen.queryByRole("region", { name: "This session" })).not.toBeInTheDocument();
  });

  test("a person the backend knows no name of shows as Anonymous", async () => {
    vi.mocked(sendGameScore).mockResolvedValue({ session: [{ rank: 1, name: null, accessoryIds: [], score: 840, isMe: false }], allTime: [] });
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    expect(linesOf("This session")[0]).toHaveTextContent("1. Anonymous840");
  });

  test("a cheated game of another person shows their picture and the tag Cheater, and no rank", async () => {
    vi.mocked(sendGameScore).mockResolvedValue({
      session: [
        { rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true },
        { rank: null, name: "Alan Turing", accessoryIds: ["crown"], score: 9000, isMe: false },
      ],
      allTime: [],
    });
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "This session" });

    const [rankedLine, cheatedLine] = linesOf("This session");
    expect(cheatedLine.textContent).toBe("Alan TuringCheater9000");
    expect(drawnLayersOf(cheatedLine)).toEqual(["layer-head", "layer-crown"]);
    expect(rankedLine).not.toHaveTextContent("Cheater");
  });

  test("the end screen says that the score is refused, and shows the best score of this browser", async () => {
    vi.mocked(sendGameScore).mockRejectedValue(new ScoreRefusedError());
    localStorage.setItem(BEST_SCORE_KEY, "2000");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(await screen.findByText("The server refused this score: it does not go on the scoreboard.")).toBeInTheDocument();
    expect(screen.getByTestId("game-end-screen")).toHaveTextContent("Best score: 2000");
    expect(screen.queryByRole("region", { name: "This session" })).not.toBeInTheDocument();
  });

  test("a refused score shows no new record badge, even as the best of this browser", async () => {
    localStorage.setItem(BEST_SCORE_KEY, "500");
    vi.mocked(sendGameScore).mockRejectedValue(new ScoreRefusedError());
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByText("The server refused this score: it does not go on the scoreboard.");

    expect(screen.queryByText("New record!")).not.toBeInTheDocument();
  });

  test("when the score cannot be sent, the end screen says the scoreboard is unavailable and keeps the best score of this browser", async () => {
    vi.mocked(sendGameScore).mockRejectedValue(new Error("boom"));
    localStorage.setItem(BEST_SCORE_KEY, "2000");
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(await screen.findByText("The scoreboard is not available at the moment.")).toBeInTheDocument();
    expect(screen.getByTestId("game-end-screen")).toHaveTextContent("Best score: 2000");
  });

  test("a game the backend never started sends no score", async () => {
    vi.mocked(requestGameToken).mockRejectedValue(new Error("not found"));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(await screen.findByText("The scoreboard is not available at the moment.")).toBeInTheDocument();
    expect(sendGameScore).not.toHaveBeenCalled();
  });

  test("the answer about a game already replayed does not show on the next end screen", async () => {
    let answerFirstGame = () => {};
    vi
      .mocked(sendGameScore)
      .mockReturnValueOnce(new Promise((resolve) => (answerFirstGame = () => resolve(scoreboards))))
      .mockReturnValue(new Promise(() => {}));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();
    await waitFor(() => expect(sendGameScore).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));

    await act(async () => answerFirstGame());

    expect(screen.getByText("Sending the score…")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "This session" })).not.toBeInTheDocument();
  });
});

describe("the full scoreboard of the end screen", () => {
  beforeEach(() => localStorage.clear());

  const eightPlayersWithOneCheatedGame = [
    { rank: 1, name: "Grace Hopper", accessoryIds: ["crown"], score: 800, isMe: false },
    { rank: 2, name: "Linus Torvalds", accessoryIds: [], score: 700, isMe: false },
    { rank: 3, name: "Alan Turing", accessoryIds: [], score: 600, isMe: false },
    { rank: 4, name: "Barbara Liskov", accessoryIds: [], score: 500, isMe: false },
    { rank: 5, name: "Edsger Dijkstra", accessoryIds: [], score: 400, isMe: false },
    { rank: 6, name: "Ada Lovelace", accessoryIds: [], score: 300, isMe: true },
    { rank: 7, name: "Donald Knuth", accessoryIds: [], score: 200, isMe: false },
    { rank: 8, name: "Tony Hoare", accessoryIds: [], score: 100, isMe: false },
    { rank: null, name: "Tony Hoare", accessoryIds: [], score: 9000, isMe: false },
  ];

  const openFullScoreboard = () => {
    fireEvent.click(screen.getByRole("button", { name: "Full scoreboard" }));

    return screen.getByRole("dialog", { name: "Full scoreboard" });
  };

  test("lists every player with rank, picture, name and score, the player's line marked", async () => {
    vi.mocked(getFullScoreboard).mockResolvedValue(eightPlayersWithOneCheatedGame);
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();

    const fullScoreboard = openFullScoreboard();

    const lines = await within(fullScoreboard).findAllByRole("listitem");
    expect(lines).toHaveLength(9);
    expect(lines[0]).toHaveTextContent("1. Grace Hopper800");
    expect(drawnLayersOf(lines[0])).toEqual(["layer-head", "layer-crown"]);
    expect(lines[5]).toHaveTextContent("6. Ada Lovelace (you)300");
    expect(lines[5]).toHaveAttribute("aria-current", "true");
    expect(lines[8]).toHaveTextContent("Tony HoareCheater9000");
  });

  test("the window shows a loader while the scoreboard is being read", () => {
    vi.mocked(getFullScoreboard).mockReturnValue(new Promise(() => {}));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();

    const fullScoreboard = openFullScoreboard();

    expect(within(fullScoreboard).getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  test("the window says so when the scoreboard cannot be read", async () => {
    vi.mocked(getFullScoreboard).mockRejectedValue(new Error("not found"));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();

    const fullScoreboard = openFullScoreboard();

    expect(await within(fullScoreboard).findByRole("alert")).toHaveTextContent("The scoreboard is not available");
    expect(within(fullScoreboard).queryByRole("status", { name: "Loading" })).not.toBeInTheDocument();
  });

  test("opened while the score is being sent, the window reads the scoreboard once the server has the score", async () => {
    let answerTheScore = () => {};
    vi.mocked(sendGameScore).mockReturnValue(new Promise((resolve) => (answerTheScore = () => resolve(scoreboards))));
    vi.mocked(getFullScoreboard).mockResolvedValue(eightPlayersWithOneCheatedGame);
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();
    const fullScoreboard = openFullScoreboard();
    expect(getFullScoreboard).not.toHaveBeenCalled();
    expect(within(fullScoreboard).getByRole("status", { name: "Loading" })).toBeInTheDocument();

    await act(async () => answerTheScore());

    expect(await within(fullScoreboard).findAllByRole("listitem")).toHaveLength(9);
  });

  test("with a refused score, the window reads the scoreboard", async () => {
    vi.mocked(sendGameScore).mockRejectedValue(new ScoreRefusedError());
    vi.mocked(getFullScoreboard).mockResolvedValue(eightPlayersWithOneCheatedGame);
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();
    await screen.findByText("The server refused this score: it does not go on the scoreboard.");

    const fullScoreboard = openFullScoreboard();

    expect(await within(fullScoreboard).findAllByRole("listitem")).toHaveLength(9);
  });

  test("each opening of the window reads the scoreboard again", async () => {
    vi
      .mocked(getFullScoreboard)
      .mockResolvedValueOnce([{ rank: 1, name: "Grace Hopper", accessoryIds: [], score: 800, isMe: false }])
      .mockResolvedValue([{ rank: 1, name: "Linus Torvalds", accessoryIds: [], score: 900, isMe: false }]);
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();
    await screen.findByRole("region", { name: "All time" });
    const firstWindow = openFullScoreboard();
    await within(firstWindow).findByRole("listitem");
    fireEvent.click(within(firstWindow).getByRole("button", { name: "Close" }));

    const secondWindow = openFullScoreboard();

    expect(await within(secondWindow).findByRole("listitem")).toHaveTextContent("1. Linus Torvalds900");
  });

  test("its button closes the full scoreboard, and the end screen stays", async () => {
    vi.mocked(getFullScoreboard).mockResolvedValue(eightPlayersWithOneCheatedGame);
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    loseAt840();
    const fullScoreboard = openFullScoreboard();

    fireEvent.click(within(fullScoreboard).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog", { name: "Full scoreboard" })).not.toBeInTheDocument();
    expect(screen.getByTestId("game-end-screen")).toBeInTheDocument();
  });

  test("Escape closes the full scoreboard and leaves the game window open", async () => {
    vi.mocked(getFullScoreboard).mockResolvedValue(eightPlayersWithOneCheatedGame);
    const onClose = vi.fn();
    render(<GameWindow sessionCode="OPEN01" onClose={onClose} />);
    loseAt840();
    const fullScoreboard = openFullScoreboard();

    fireEvent.keyDown(fullScoreboard, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Full scoreboard" })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  test("the end screen has the button at once, while the score is being sent", () => {
    vi.mocked(sendGameScore).mockReturnValue(new Promise(() => {}));
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();

    expect(screen.getByRole("button", { name: "Full scoreboard" })).toBeInTheDocument();
  });

  test("the full scoreboard is not read until its window is opened", async () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);

    loseAt840();
    await screen.findByRole("region", { name: "All time" });

    expect(getFullScoreboard).not.toHaveBeenCalled();
  });
});

describe("the sound of the game window", () => {
  beforeEach(() => localStorage.clear());

  test("no music plays before the click on Jouer", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    const isPlayingBeforeClick = mockAudio.state.isMusicPlaying;

    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(isPlayingBeforeClick).toBe(false);
    expect(mockAudio.state.isMusicPlaying).toBe(true);
  });

  test("what happens in the game is heard", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "prendre un coup" }));

    expect(mockAudio.played).toEqual(["playerHit"]);
  });

  test("the mute button turns the sound off and back on", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));

    fireEvent.click(screen.getByRole("button", { name: "Mute the sound" }));
    fireEvent.click(screen.getByRole("button", { name: "prendre un coup" }));
    const playedWhileMuted = [...mockAudio.played];
    fireEvent.click(screen.getByRole("button", { name: "Turn the sound back on" }));

    expect(playedWhileMuted).toEqual([]);
    expect(mockAudio.state.isMusicPlaying).toBe(true);
  });

  test("Rejouer brings the music of a new game", () => {
    render(<GameWindow sessionCode="OPEN01" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("button", { name: "perdre à 840" }));
    const isPlayingOnEndScreen = mockAudio.state.isMusicPlaying;

    fireEvent.click(screen.getByRole("button", { name: "Replay" }));

    expect(isPlayingOnEndScreen).toBe(false);
    expect(mockAudio.state.isMusicPlaying).toBe(true);
  });
});
