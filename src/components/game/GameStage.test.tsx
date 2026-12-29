import { fireEvent, render, screen } from "@testing-library/react";
import { GameStage } from "./GameStage";

const callbacks = { onStats: () => {}, onGameOver: () => {}, onEvents: () => {}, onPauseChange: () => {} };
const startedStage = <GameStage isStarted isOver={false} {...callbacks} />;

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

  test("a pause and its end are told to the sound", () => {
    const onPauseChange = jest.fn();
    render(<GameStage isStarted isOver={false} {...callbacks} onPauseChange={onPauseChange} />);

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
    render(<GameStage isStarted isOver {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });

  test("a game that has not started does not pause", () => {
    render(<GameStage isStarted={false} isOver={false} {...callbacks} />);

    fireEvent.blur(window);

    expect(screen.queryByText("Jeu en pause")).not.toBeInTheDocument();
  });
});
