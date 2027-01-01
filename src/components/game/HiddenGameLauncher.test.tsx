import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { requestGameToken } from "../../api/gameScores";
import { MessageModal } from "../design";
import { GameLauncher } from "./GameLauncher";
import { HiddenGameLauncher } from "./HiddenGameLauncher";
import { createFakeAudio } from "./sound/fakeAudio";
import { waitForGameCode } from "./testGameCode";

vi.mock("./sound/webAudio", () => ({ openWebAudio: () => mockAudio.open() }));
vi.mock("../../api/gameScores", () => ({
  getSessionPodium: () => Promise.resolve([]),
  requestGameToken: vi.fn(),
  sendGameScore: vi.fn(),
}));
// jsdom ne dessine pas : la scène du jeu n'est pas montée.
vi.mock("./GameStage", () => ({ GameStage: () => null }));

// Note si le code de la fenêtre de jeu a été chargé.
let mockIsGameCodeLoaded = false;
vi.mock("./GameWindow", () => {
  mockIsGameCodeLoaded = true;
  return vi.importActual("./GameWindow");
});

// Charge d'avance le vrai code de la fenêtre de jeu : le charger à son ouverture pourrait dépasser l'attente de findByRole.
// Cet appel ne passe pas par le mock : mockIsGameCodeLoaded reste à false jusqu'à ce que le lanceur charge la fenêtre.
await vi.importActual("./GameWindow");

let mockAudio = createFakeAudio();

// jsdom n'a pas de matchMedia : l'écran dit s'il peut jouer.
const givenScreen = ({ canPlay }: { canPlay: boolean }) => {
  window.matchMedia = () =>
    ({ matches: canPlay, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList;
};

const pressSlash = (target: Element = document.body) => fireEvent.keyDown(target, { key: "/" });

const commandField = () => screen.getByRole("textbox", { name: "Commande" });

const enterCommand = (command: string) => userEvent.type(commandField(), `${command}{enter}`);

beforeEach(() => {
  givenScreen({ canPlay: true });
  mockAudio = createFakeAudio();
  vi.mocked(requestGameToken).mockReset().mockResolvedValue("token-1");
});

describe("opening the command line", () => {
  test("pressing / opens the command line, with the focus in its empty field", () => {
    render(<HiddenGameLauncher />);

    const isSlashTyped = pressSlash();

    expect(screen.getByRole("dialog", { name: "Ligne de commande" })).toBeInTheDocument();
    expect(commandField()).toHaveFocus();
    expect(commandField()).toHaveValue("");
    expect(isSlashTyped).toBe(false);
  });
});

describe("when / opens nothing", () => {
  test("in a field or an editable element, / is typed as usual", () => {
    render(
      <>
        <HiddenGameLauncher />
        <input aria-label="nom" />
        <textarea aria-label="commentaire" />
        <select aria-label="sauce" />
        <div contentEditable suppressContentEditableWarning>
          <b>note</b>
        </div>
      </>
    );
    const editables = [
      screen.getByRole("textbox", { name: "nom" }),
      screen.getByRole("textbox", { name: "commentaire" }),
      screen.getByRole("combobox", { name: "sauce" }),
      screen.getByText("note"),
    ];

    const areSlashesTyped = editables.map((editable) => pressSlash(editable));

    expect(areSlashesTyped).toEqual([true, true, true, true]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("on a screen that cannot play, / opens nothing", () => {
    givenScreen({ canPlay: false });
    render(<HiddenGameLauncher />);

    pressSlash();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("while a window is open over the page, / opens nothing", () => {
    render(
      <>
        <HiddenGameLauncher />
        <MessageModal title="Code manquant" text="Entrez un code." closeLabel="OK" onClose={() => {}} />
      </>
    );

    pressSlash(screen.getByRole("button", { name: "OK" }));

    expect(screen.queryByRole("dialog", { name: "Ligne de commande" })).not.toBeInTheDocument();
  });

  test("with Ctrl or Cmd held, / stays a shortcut of the browser", () => {
    render(<HiddenGameLauncher />);

    fireEvent.keyDown(document.body, { key: "/", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "/", metaKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("the secret word", () => {
  // Le code de la fenêtre ne se charge qu'une fois par fichier de test : ce test doit l'ouvrir le premier.
  test("the game's code is not loaded before the secret word is typed", async () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    expect(mockIsGameCodeLoaded).toBe(false);

    enterCommand("bintje");
    await screen.findByRole("button", { name: "Jouer" });

    expect(mockIsGameCodeLoaded).toBe(true);
  });

  test("bintje, whatever its case and the spaces around, closes the command line and opens the game without a session", async () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("  BinTje ");

    expect(screen.getByRole("dialog", { name: "Frites contre légumes" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Ligne de commande" })).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: "Jouer" }));
    expect(requestGameToken).toHaveBeenCalledWith(undefined);
  });
});

describe("when the game is on screen", () => {
  test("while the game opened from the page's button is on screen, / opens nothing", async () => {
    render(
      <>
        <HiddenGameLauncher />
        <GameLauncher sessionCode="OPEN01" />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Jouer en attendant" }));
    await screen.findByRole("dialog", { name: "Frites contre légumes" });

    pressSlash();

    expect(screen.queryByRole("dialog", { name: "Ligne de commande" })).not.toBeInTheDocument();
  });
});

// Les tests ne chargent pas Tailwind : la classe est le seul signe de la secousse.
const SHAKE_CLASS = "motion-safe:animate-shake";

describe("another word", () => {
  test("a wrong word empties the field and shakes the window, and no visible text answers it", () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    expect(screen.getByRole("dialog")).not.toHaveClass(SHAKE_CLASS);

    enterCommand("frites");

    expect(commandField()).toHaveValue("");
    expect(screen.getByRole("dialog")).toHaveClass(SHAKE_CLASS);
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    expect(screen.getByRole("dialog").textContent).toBe("commande introuvable : frites>");
  });

  test("a screen reader is told that a word is wrong, and aide is no exception", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand(" Aide ");

    expect(screen.getByRole("status").textContent).toBe("commande introuvable : Aide");
  });

  test("the same wrong word typed again shakes the window again and is announced again", () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    enterCommand("frites");
    const firstAnnouncement = screen.getByText("commande introuvable : frites");
    // Une animation CSS ne repart que si sa classe est retirée puis remise.
    const classChanges = new MutationObserver(() => {});
    classChanges.observe(screen.getByRole("dialog"), { attributeFilter: ["class"], attributeOldValue: true });

    enterCommand("frites");

    const classesBeforeEachChange = classChanges.takeRecords().map(({ oldValue }) => oldValue);
    expect(classesBeforeEachChange).toContainEqual(expect.not.stringContaining(SHAKE_CLASS));
    expect(screen.getByRole("dialog")).toHaveClass(SHAKE_CLASS);
    expect(screen.getByText("commande introuvable : frites")).not.toBe(firstAnnouncement);
  });

  test("Enter on an empty line shakes nothing and announces nothing", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("   ");

    expect(screen.getByRole("dialog")).not.toHaveClass(SHAKE_CLASS);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

// Comme une page : un bouton a le focus quand la personne tape /.
const givenPageWithFocusedButton = () => {
  render(
    <>
      <button>Commander</button>
      <HiddenGameLauncher />
    </>
  );
  const button = screen.getByRole("button", { name: "Commander" });
  button.focus();

  return button;
};

describe("the look of the command line", () => {
  // Les tests ne chargent pas Tailwind : les classes sont le seul signe de l'apparence.
  test("the window looks like a terminal: a dark background, light text in the receipt's monospace font, not put in capitals, and a > prompt", () => {
    render(<HiddenGameLauncher />);

    pressSlash();

    const commandLine = screen.getByRole("dialog");
    expect(commandLine).toHaveClass("bg-ink", "text-paper", "font-till");
    expect(commandLine).not.toHaveClass("uppercase");
    expect(commandLine).toHaveTextContent(">");
  });

  test("the focused field has no ring, border or colour change, only a light cursor", () => {
    render(<HiddenGameLauncher />);

    pressSlash();

    expect(commandField()).toHaveClass("bg-transparent", "outline-none", "caret-paper");
    expect(commandField().className).not.toMatch(/focus|ring|border/);
  });

  test("the window shows no title and no button, and a screen reader still gets its name", () => {
    render(<HiddenGameLauncher />);

    pressSlash();

    expect(screen.getByRole("dialog", { name: "Ligne de commande" })).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText("Ligne de commande")).not.toBeInTheDocument();
  });
});

describe("a click inside the window", () => {
  test("a click beside the field leaves the cursor in it, so what is typed next is not lost", () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    enterCommand("frites");

    userEvent.click(screen.getByRole("dialog"));
    userEvent.click(screen.getByText(">"));
    userEvent.keyboard("bin");

    expect(commandField()).toHaveFocus();
    expect(commandField()).toHaveValue("bin");
  });

  test("a click puts the cursor back in a field that lost it", () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    commandField().blur();

    userEvent.click(screen.getByRole("dialog"));

    expect(commandField()).toHaveFocus();
  });

  test("a press in the field itself stays the browser's, to place the cursor or select text", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    const isPressLeftToBrowser = fireEvent.mouseDown(commandField());

    expect(isPressLeftToBrowser).toBe(true);
  });
});

describe("during the loading", () => {
  // Les tests ne chargent pas Tailwind : la classe est le seul signe du retard.
  test("the loader stays unseen at first, so that a quick opening shows none", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("bintje");

    expect(screen.getByRole("status", { name: "Chargement" }).parentElement).toHaveClass("animate-loader-appear");
  });

  test("the game waits for the loader to have been painted", async () => {
    // Le navigateur n'a pas encore peint : il n'appelle pas les demandes d'image.
    const frameRequests: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frameRequests.push(callback));
    render(<HiddenGameLauncher />);
    pressSlash();
    enterCommand("bintje");
    await waitForGameCode();
    expect(screen.queryByRole("button", { name: "Jouer" })).not.toBeInTheDocument();

    await act(async () => frameRequests.forEach((callback) => callback(0)));
    // La demande d'image passe avant la peinture : le jeu attend encore.
    expect(screen.queryByRole("button", { name: "Jouer" })).not.toBeInTheDocument();

    expect(await screen.findByRole("button", { name: "Jouer" })).toBeInTheDocument();
  });
});

describe("once the game is there", () => {
  test("the loader is gone and the focus is on Jouer", async () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("bintje");

    expect(await screen.findByRole("button", { name: "Jouer" })).toHaveFocus();
    expect(screen.queryByRole("status", { name: "Chargement" })).not.toBeInTheDocument();
  });
});

describe("closing", () => {
  test("Escape closes the command line and gives the focus back to where it was", () => {
    const button = givenPageWithFocusedButton();
    pressSlash(button);

    userEvent.keyboard("{esc}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  test("a click outside the window closes the command line", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    userEvent.click(screen.getByTestId("modal-backdrop"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("closing the game gives the focus back to where it was before the command line", async () => {
    const button = givenPageWithFocusedButton();
    pressSlash(button);
    enterCommand("bintje");

    await screen.findByRole("button", { name: "Jouer" });

    fireEvent.click(screen.getByRole("button", { name: "Fermer le jeu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
