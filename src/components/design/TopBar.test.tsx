import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TopBar } from "./TopBar";

const doNothing = () => {};
const camille = { fullName: "Camille Dupont", email: "camille@example.com", onSignOut: doNothing };
const jeanWithoutName = { email: "jean@example.com", onSignOut: doNothing };
const sessionWithWorkingCopy = { code: "FRITE7", onCopy: () => Promise.resolve() };

describe("TopBar", () => {
  test("the bar shows the mascot at 44px with the name OnlyFries", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    const header = screen.getByRole("banner");
    expect(header).toHaveTextContent("OnlyFries");
    expect(screen.getByTestId("top-bar-mascot")).toHaveAttribute("src", "/mascot/rest.svg");
    expect(screen.getByTestId("top-bar-mascot")).toHaveClass("h-11", "w-11");
  });

  test("a click on the mascot and name asks for the start page", () => {
    const onGoToStartPage = jest.fn();
    render(<TopBar person={jeanWithoutName} onGoToStartPage={onGoToStartPage} />);

    fireEvent.click(screen.getByRole("button", { name: "OnlyFries" }));

    expect(onGoToStartPage).toHaveBeenCalledTimes(1);
  });

  test("with a session, the bar shows its code, and a click on Copier asks for the copy of the session link", async () => {
    const onCopy = jest.fn();
    render(<TopBar person={jeanWithoutName} session={{ code: "FRITE7", onCopy }} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await screen.findByRole("button", { name: "Copié" });

    expect(screen.getByRole("banner")).toHaveTextContent("FRITE7");
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  test("after a copy, the label of the button is Copié for 2 seconds, then Copier again", async () => {
    jest.useFakeTimers();
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await screen.findByRole("button", { name: "Copié" });
    act(() => {
      jest.advanceTimersByTime(1999);
    });
    expect(screen.getByRole("button", { name: "Copié" })).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(screen.getByRole("button", { name: "Copier" })).toBeInTheDocument();
    jest.useRealTimers();
  });

  test("a second click on the copy button keeps Copié for 2 more seconds", async () => {
    jest.useFakeTimers();
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await screen.findByRole("button", { name: "Copié" });
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    fireEvent.click(screen.getByRole("button", { name: "Copié" }));
    await screen.findByRole("button", { name: "Copié" });
    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(screen.getByRole("button", { name: "Copié" })).toBeInTheDocument();
    jest.useRealTimers();
  });

  test("when the copy fails, the label of the button stays Copier", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    const session = { code: "FRITE7", onCopy: () => Promise.reject(new Error("clipboard refused")) };
    render(<TopBar person={jeanWithoutName} session={session} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await waitFor(() => expect(consoleError).toHaveBeenCalled());

    expect(screen.getByRole("button", { name: "Copier" })).toBeInTheDocument();
    consoleError.mockRestore();
  });

  test("without a session, the bar has no code and no copy button", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("banner")).not.toHaveTextContent("Session");
    expect(screen.queryByRole("button", { name: "Copier" })).not.toBeInTheDocument();
  });

  test("the initials are the first letters of the first two words of the full name, in capitals", () => {
    render(<TopBar person={{ ...jeanWithoutName, fullName: "camille dupont martin" }} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "camille dupont martin" })).toHaveTextContent(/^CD$/);
  });

  test("a name of one word gives its first letter", () => {
    render(<TopBar person={{ ...jeanWithoutName, fullName: "Camille" }} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "Camille" })).toHaveTextContent(/^C$/);
  });

  test("with no full name, the initial and the accessible name come from the email", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "jean@example.com" })).toHaveTextContent(/^J$/);
  });

  test("a full name of spaces only counts as no full name", () => {
    render(<TopBar person={{ ...jeanWithoutName, fullName: "  " }} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "jean@example.com" })).toHaveTextContent(/^J$/);
  });

  test("the initials sit in a round badge with the outline", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "Camille Dupont" })).toHaveClass("rounded-full", "border-line", "border-ink");
  });

  test("the bar is striped, with the striped awning under it", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("banner")).toHaveClass("bg-awning", "border-b-line", "border-ink");
    expect(screen.getByTestId("awning-trim")).toHaveClass("bg-awning-trim", "bg-repeat-x");
  });

  test("with a session, the name is hidden on a phone to leave room for the code", () => {
    render(<TopBar person={jeanWithoutName} session={{ code: "FRITE7", onCopy: jest.fn() }} onGoToStartPage={doNothing} />);

    expect(screen.getByText("OnlyFries")).toHaveClass("sr-only", "sm:not-sr-only");
  });

  test("without a session, the name is shown at every width", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    expect(screen.getByText("OnlyFries")).not.toHaveClass("sr-only");
  });

  test("for a person who is not signed in, the bar has no initials", () => {
    render(<TopBar onGoToStartPage={doNothing} />);

    expect(screen.getAllByRole("button")).toEqual([screen.getByRole("button", { name: "OnlyFries" })]);
  });

  test("a click on the initials opens a block with the name, the email and Se déconnecter", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);
    expect(screen.queryByRole("button", { name: "Se déconnecter" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    const block = screen.getByRole("group", { name: "Mon compte" });
    expect(block).toHaveTextContent("Camille Dupont");
    expect(block).toHaveTextContent("camille@example.com");
    expect(within(block).getByRole("button", { name: "Se déconnecter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Camille Dupont" })).toHaveAttribute("aria-expanded", "true");
  });

  test("a second click on the initials closes the block", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));
    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    expect(screen.queryByRole("group", { name: "Mon compte" })).not.toBeInTheDocument();
  });

  test("a press outside the block closes it", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    fireEvent.pointerDown(document.body);

    expect(screen.queryByRole("group", { name: "Mon compte" })).not.toBeInTheDocument();
  });

  test("a press inside the block leaves it open", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    fireEvent.pointerDown(screen.getByText("camille@example.com"));

    expect(screen.getByRole("group", { name: "Mon compte" })).toBeInTheDocument();
  });

  test("Escape closes the block and puts the focus back on the initials", () => {
    render(<TopBar person={camille} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    fireEvent.keyDown(screen.getByRole("button", { name: "Se déconnecter" }), { key: "Escape" });

    expect(screen.queryByRole("group", { name: "Mon compte" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Camille Dupont" })).toHaveFocus();
  });

  test("a click on Se déconnecter asks to sign the person out", () => {
    const onSignOut = jest.fn();
    render(<TopBar person={{ ...camille, fullName: undefined, onSignOut }} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: "camille@example.com" }));

    fireEvent.click(screen.getByRole("button", { name: "Se déconnecter" }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
