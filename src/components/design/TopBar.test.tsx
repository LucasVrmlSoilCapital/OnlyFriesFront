import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TopBar } from "./TopBar";

const doNothing = () => {};
const sessionWithWorkingCopy = { code: "FRITE7", onCopy: () => Promise.resolve() };

describe("TopBar", () => {
  test("the bar shows the mascot at 44px with the name OnlyFries", () => {
    render(<TopBar email="camille.dupont@example.com" onGoToStartPage={doNothing} />);

    const header = screen.getByRole("banner");
    expect(header).toHaveTextContent("OnlyFries");
    expect(screen.getByTestId("top-bar-mascot")).toHaveAttribute("src", "/mascot/rest.svg");
    expect(screen.getByTestId("top-bar-mascot")).toHaveClass("h-11", "w-11");
  });

  test("a click on the mascot and name asks for the start page", () => {
    const onGoToStartPage = jest.fn();
    render(<TopBar email="camille.dupont@example.com" onGoToStartPage={onGoToStartPage} />);

    fireEvent.click(screen.getByRole("button", { name: "OnlyFries" }));

    expect(onGoToStartPage).toHaveBeenCalledTimes(1);
  });

  test("with a session, the bar shows its code, and a click on Copier asks for the copy of the session link", async () => {
    const onCopy = jest.fn();
    render(<TopBar email="camille.dupont@example.com" session={{ code: "FRITE7", onCopy }} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await screen.findByRole("button", { name: "Copié" });

    expect(screen.getByRole("banner")).toHaveTextContent("FRITE7");
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  test("after a copy, the label of the button is Copié for 2 seconds, then Copier again", async () => {
    jest.useFakeTimers();
    render(<TopBar email="jean@example.com" session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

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
    render(<TopBar email="jean@example.com" session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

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
    render(<TopBar email="jean@example.com" session={session} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: "Copier" }));
    await waitFor(() => expect(consoleError).toHaveBeenCalled());

    expect(screen.getByRole("button", { name: "Copier" })).toBeInTheDocument();
    consoleError.mockRestore();
  });

  test("without a session, the bar has no code and no copy button", () => {
    render(<TopBar email="camille.dupont@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("banner")).not.toHaveTextContent("Session");
    expect(screen.queryByRole("button", { name: "Copier" })).not.toBeInTheDocument();
  });

  test("the initials are the first letters of the first two words of the full name, in capitals", () => {
    render(<TopBar fullName="camille dupont martin" email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("img", { name: "camille dupont martin" })).toHaveTextContent(/^CD$/);
  });

  test("a name of one word gives its first letter", () => {
    render(<TopBar fullName="Camille" email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("img", { name: "Camille" })).toHaveTextContent(/^C$/);
  });

  test("with no full name, the initial and the accessible name come from the email", () => {
    render(<TopBar email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("img", { name: "jean@example.com" })).toHaveTextContent(/^J$/);
  });

  test("a full name of spaces only counts as no full name", () => {
    render(<TopBar fullName="  " email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("img", { name: "jean@example.com" })).toHaveTextContent(/^J$/);
  });

  test("the initials sit in a round badge with the outline", () => {
    render(<TopBar fullName="Camille Dupont" email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("img", { name: "Camille Dupont" })).toHaveClass("rounded-full", "border-line", "border-ink");
  });

  test("the bar is striped, with the striped awning under it", () => {
    render(<TopBar email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByRole("banner")).toHaveClass("bg-awning", "border-b-line", "border-ink");
    expect(screen.getByTestId("awning-trim")).toHaveClass("bg-awning-trim", "bg-repeat-x");
  });

  test("with a session, the name is hidden on a phone to leave room for the code", () => {
    render(<TopBar email="jean@example.com" session={{ code: "FRITE7", onCopy: jest.fn() }} onGoToStartPage={doNothing} />);

    expect(screen.getByText("OnlyFries")).toHaveClass("sr-only", "sm:not-sr-only");
  });

  test("without a session, the name is shown at every width", () => {
    render(<TopBar email="jean@example.com" onGoToStartPage={doNothing} />);

    expect(screen.getByText("OnlyFries")).not.toHaveClass("sr-only");
  });
});
