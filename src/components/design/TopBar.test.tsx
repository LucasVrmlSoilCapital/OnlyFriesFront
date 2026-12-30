import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TopBar } from "./TopBar";

const doNothing = () => {};
const camille = { fullName: "Camille Dupont", email: "camille@example.com", onOpenProfile: doNothing, onSignOut: doNothing };
const jeanWithoutName = { email: "jean@example.com", onOpenProfile: doNothing, onSignOut: doNothing };
const sessionWithWorkingCopy = { code: "FRITE7", onCopy: () => Promise.resolve() };

const copyLinkButtonName = "Copier le lien de la session FRITE7";

describe("TopBar", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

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

  test("with a session, one button shows its code, and a click on it asks for the copy of the session link", () => {
    const onCopy = jest.fn();
    render(<TopBar person={jeanWithoutName} session={{ code: "FRITE7", onCopy }} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));

    expect(screen.getByRole("button", { name: copyLinkButtonName })).toHaveTextContent(/^Session ?FRITE7$/);
    expect(screen.queryByRole("button", { name: "Copier" })).not.toBeInTheDocument();
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  test("the session block shows a small copy icon", () => {
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    const button = screen.getByRole("button", { name: copyLinkButtonName });

    expect(within(button).getByTestId("copy-icon")).toHaveClass("h-5", "w-5");
  });

  test("after a copy, the sticker Copié ! shows for 1.5 seconds and a screen reader hears Copié", async () => {
    jest.useFakeTimers();
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    await screen.findByText("Copié !");
    expect(screen.getByRole("status")).toHaveTextContent(/^Copié$/);
    act(() => {
      jest.advanceTimersByTime(1499);
    });
    expect(screen.getByText("Copié !")).toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(screen.queryByText("Copié !")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("the sticker has the look of the price sticker, tilted and yellow", async () => {
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));

    expect(await screen.findByText("Copié !")).toHaveClass("-rotate-3", "rounded-sticker", "border-line", "border-ink", "bg-page", "font-display");
  });

  test("a second click keeps the sticker for 1.5 more seconds", async () => {
    jest.useFakeTimers();
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    await screen.findByText("Copié !");
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    await act(() => Promise.resolve());
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(screen.getByText("Copié !")).toBeInTheDocument();
  });

  test("a copy presses the block down and pops the sticker, which fades out when it leaves", async () => {
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);
    expect(screen.getByTestId("session-block")).not.toHaveClass("motion-safe:animate-block-press");

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    const sticker = await screen.findByText("Copié !");

    expect(screen.getByTestId("session-block")).toHaveClass("motion-safe:animate-block-press");
    expect(sticker).toHaveClass("motion-safe:animate-sticker-pop-and-fade");
  });

  test("with reduced motion, the block stays still and the sticker only fades", async () => {
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    const sticker = await screen.findByText("Copié !");

    // Jest ne lit pas les media queries : une animation sans motion-safe jouerait aussi avec les mouvements réduits.
    const animationsWithReducedMotion = [...Array.from(screen.getByTestId("session-block").classList), ...Array.from(sticker.classList)].filter(
      (className) => className.startsWith("animate-")
    );
    expect(animationsWithReducedMotion).toEqual(["animate-sticker-fade"]);
  });

  test("a second click plays the animation again", async () => {
    render(<TopBar person={jeanWithoutName} session={sessionWithWorkingCopy} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    const firstSticker = await screen.findByText("Copié !");
    const firstBlock = screen.getByTestId("session-block");

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));

    // Une animation CSS ne repart que sur un nouvel élément.
    await waitFor(() => expect(screen.getByText("Copié !")).not.toBe(firstSticker));
    expect(screen.getByTestId("session-block")).not.toBe(firstBlock);
  });

  test("a sticker shown from the start does not move", () => {
    render(<TopBar person={jeanWithoutName} session={{ ...sessionWithWorkingCopy, isLinkInitiallyCopied: true }} onGoToStartPage={doNothing} />);

    expect(screen.getByText("Copié !")).not.toHaveClass("animate-sticker-fade");
    expect(screen.getByText("Copié !")).not.toHaveClass("motion-safe:animate-sticker-pop-and-fade");
    expect(screen.getByTestId("session-block")).not.toHaveClass("motion-safe:animate-block-press");
  });

  test("when the copy fails, no sticker shows", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    const session = { code: "FRITE7", onCopy: () => Promise.reject(new Error("clipboard refused")) };
    render(<TopBar person={jeanWithoutName} session={session} onGoToStartPage={doNothing} />);

    fireEvent.click(screen.getByRole("button", { name: copyLinkButtonName }));
    await waitFor(() => expect(consoleError).toHaveBeenCalled());

    expect(screen.queryByText("Copié !")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("without a session, the bar has no code and no copy button", () => {
    render(<TopBar person={jeanWithoutName} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("banner")).not.toHaveTextContent("Session");
    expect(screen.queryByRole("button", { name: copyLinkButtonName })).not.toBeInTheDocument();
  });

  test("the initials are the first letters of the first two words of the full name, in capitals", () => {
    render(<TopBar person={{ ...camille, fullName: "camille dupont martin" }} onGoToStartPage={doNothing} />);

    expect(screen.getByRole("button", { name: "camille dupont martin" })).toHaveTextContent(/^CD$/);
  });

  test("a name of one word gives its first letter", () => {
    render(<TopBar person={{ ...camille, fullName: "Camille" }} onGoToStartPage={doNothing} />);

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
    render(<TopBar person={{ ...jeanWithoutName, onSignOut }} onGoToStartPage={doNothing} />);
    fireEvent.click(screen.getByRole("button", { name: "jean@example.com" }));

    fireEvent.click(screen.getByRole("button", { name: "Se déconnecter" }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
