import { fireEvent, render, screen } from "@testing-library/react";
import { MessageModal } from "../design";
import { HiddenGameLauncher } from "./HiddenGameLauncher";

// jsdom n'a pas de matchMedia : l'écran dit s'il peut jouer.
const givenScreen = ({ canPlay }: { canPlay: boolean }) => {
  window.matchMedia = () =>
    ({ matches: canPlay, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList;
};

const pressSlash = (target: Element = document.body) => fireEvent.keyDown(target, { key: "/" });

const commandField = () => screen.getByRole("textbox", { name: "Votre message" });

beforeEach(() => givenScreen({ canPlay: true }));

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
