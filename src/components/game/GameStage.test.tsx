import { act, fireEvent, render, screen } from "@testing-library/react";
import { installFakeCanvas } from "./draw/fakeCanvas";
import { GameStage } from "./GameStage";

const callbacks = { onStats: () => {}, onGameOver: () => {}, onEvents: () => {}, onPauseChange: () => {}, onQuit: () => {} };
const startedStage = <GameStage isStarted isEndScreenShown={false} {...callbacks} />;

describe("GameStage", () => {
  // jsdom ne dessine pas : sans contexte, la scène n'écoute que le joueur.
  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

  test("a game pauses when the window loses the focus, and Reprendre resumes it", () => {
    render(startedStage);

    fireEvent.blur(window);
    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reprendre" }));

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("Escape pauses a game, and Escape again resumes it", () => {
    render(startedStage);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("holding Escape down does not pause and resume in turn", () => {
    render(startedStage);

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "Escape", repeat: true });

    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
  });

  test("the pause screen has a button to quit the game", () => {
    const onQuit = jest.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onQuit={onQuit} />);

    fireEvent.blur(window);
    fireEvent.click(screen.getByRole("button", { name: "Quitter le jeu" }));

    expect(onQuit).toHaveBeenCalled();
  });

  test("the game window is told when the game pauses and when it resumes", () => {
    const onPauseChange = jest.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onPauseChange={onPauseChange} />);

    fireEvent.blur(window);
    fireEvent.click(screen.getByRole("button", { name: "Reprendre" }));

    expect(onPauseChange.mock.calls).toEqual([[false], [true], [false]]);
  });

  test("a game pauses when the tab is hidden", () => {
    jest.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(startedStage);

    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByText("Jeu en pause")).toBeInTheDocument();
  });

  test("losing the focus on the end screen does not pause the game", () => {
    render(<GameStage isStarted isEndScreenShown {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("a game that has not started does not pause", () => {
    render(<GameStage isStarted={false} isEndScreenShown={false} {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });
});

// La boucle tourne : le test donne les images une à une.
describe("a running GameStage", () => {
  let frameCallbacks: FrameRequestCallback[] = [];

  beforeEach(() => {
    frameCallbacks = [];
    installFakeCanvas();
    // jsdom n'a pas les polices que le décor attend.
    Object.defineProperty(document, "fonts", { configurable: true, value: { load: () => Promise.resolve([]) } });
    jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frameCallbacks.push(callback));
  });

  test("the E key turns automatic shooting on, and the game window is told", () => {
    const onStats = jest.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);

    fireEvent.keyDown(window, { code: "KeyE" });
    act(() => frameCallbacks[frameCallbacks.length - 1](16));

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ isAutoShootingOn: true }));
  });

  test("a key pressed during the pause does not count once the game resumes", () => {
    const onStats = jest.fn();
    render(<GameStage isStarted isEndScreenShown={false} {...callbacks} onStats={onStats} />);

    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { code: "KeyE" });
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => frameCallbacks[frameCallbacks.length - 1](16));

    expect(onStats).toHaveBeenLastCalledWith(expect.objectContaining({ isAutoShootingOn: false }));
  });
});
