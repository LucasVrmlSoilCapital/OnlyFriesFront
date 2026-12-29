import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { requestGameToken } from "../../api/gameScores";
import { MessageModal } from "../design";
import { GameLauncher } from "./GameLauncher";
import { HiddenGameLauncher } from "./HiddenGameLauncher";
import { createFakeAudio } from "./sound/fakeAudio";

jest.mock("./sound/webAudio", () => ({ openWebAudio: () => mockAudio.open() }));
jest.mock("../../api/gameScores", () => ({
  getSessionPodium: () => Promise.resolve([]),
  requestGameToken: jest.fn(),
  sendGameScore: jest.fn(),
}));
// jsdom ne dessine pas : la scène du jeu n'est pas montée.
jest.mock("./GameStage", () => ({ GameStage: () => null }));

// Note si le code de la fenêtre de jeu a été chargé.
let mockIsGameCodeLoaded = false;
jest.mock("./GameWindow", () => {
  mockIsGameCodeLoaded = true;
  return jest.requireActual("./GameWindow");
});

let mockAudio = createFakeAudio();

// jsdom n'a pas de matchMedia : l'écran dit s'il peut jouer.
const givenScreen = ({ canPlay }: { canPlay: boolean }) => {
  window.matchMedia = () =>
    ({ matches: canPlay, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList;
};

const pressSlash = (target: Element = document.body) => fireEvent.keyDown(target, { key: "/" });

const commandField = () => screen.getByRole("textbox", { name: "Votre message" });

const enterCommand = (command: string) => userEvent.type(commandField(), `${command}{enter}`);

beforeEach(() => {
  givenScreen({ canPlay: true });
  mockAudio = createFakeAudio();
  jest.mocked(requestGameToken).mockReset().mockResolvedValue("token-1");
});

describe("opening the command line", () => {
  test("pressing / opens the command line, with the focus in its empty field", () => {
    render(<HiddenGameLauncher />);

    const isSlashTyped = pressSlash();

    expect(screen.getByRole("dialog", { name: "Le passe-plat" })).toBeInTheDocument();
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

    expect(screen.queryByRole("dialog", { name: "Le passe-plat" })).not.toBeInTheDocument();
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
    await screen.findByRole("dialog", { name: "Frites contre légumes" });

    expect(mockIsGameCodeLoaded).toBe(true);
  });

  test("bintje, whatever its case and the spaces around, closes the command line and opens the game without a session", async () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("  BinTje ");

    expect(await screen.findByRole("dialog", { name: "Frites contre légumes" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Le passe-plat" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Jouer" }));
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

    expect(screen.queryByRole("dialog", { name: "Le passe-plat" })).not.toBeInTheDocument();
  });
});

describe("another word", () => {
  test("another word gets a funny answer under what was typed, and the answers take turns", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    const answers = ["Frites ?", "Mayo", "salade", "ketchup"].map((word) => {
      enterCommand(word);
      return screen.getByRole("status").textContent;
    });

    expect(answers).toEqual([
      "> Frites ?Connais pas. Tapez « aide » si vous séchez.",
      "> MayoCe n'est pas au menu. La friteuse est formelle.",
      "> saladeRaté ! Même la sauce andalouse n'a pas compris.",
      "> ketchupConnais pas. Tapez « aide » si vous séchez.",
    ]);
    expect(commandField()).toHaveValue("");
  });

  test("Enter on an empty line gets no answer", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("   ");

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("aide", () => {
  test("aide, whatever its case, answers a hint that does not give the secret word", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand(" AIDE ");

    expect(screen.getByRole("status")).toHaveTextContent("Indice : mon nom est celui de la reine des patates à frites.");
    expect(screen.getByRole("dialog")).not.toHaveTextContent(/bintje/i);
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
  test("the title is in capitals in the display font, the typed text and the answers as typed in the receipt's font", () => {
    render(<HiddenGameLauncher />);
    pressSlash();

    enterCommand("Frites");

    expect(screen.getByText("Le passe-plat")).toHaveClass("uppercase");
    expect(screen.getByRole("heading", { name: "Le passe-plat" })).toHaveClass("font-display");
    const commandLineScreen = screen.getByTestId("command-line-screen");
    expect(commandLineScreen).toHaveClass("font-till");
    expect(commandLineScreen).toContainElement(commandField());
    expect(commandLineScreen).toContainElement(screen.getByRole("status"));
    expect(commandLineScreen).not.toHaveClass("uppercase");
  });

  test("the hint asked again is written anew, so that a screen reader announces it again", () => {
    render(<HiddenGameLauncher />);
    pressSlash();
    enterCommand("aide");
    const firstHint = screen.getByText(/^Indice/);

    enterCommand("aide");

    expect(screen.getByText(/^Indice/)).not.toBe(firstHint);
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

  test("closing the game gives the focus back to where it was before the command line", async () => {
    const button = givenPageWithFocusedButton();
    pressSlash(button);
    enterCommand("bintje");

    fireEvent.click(await screen.findByRole("button", { name: "Fermer le jeu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });
});
