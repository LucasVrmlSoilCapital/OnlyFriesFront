import { act, render, screen } from "@testing-library/react";
import { FryRain } from "./FryRain";

describe("FryRain", () => {
  afterEach(() => jest.useRealTimers());

  test("the rain is made of Bintje's fries", () => {
    render(<FryRain />);

    const fries = screen.getAllByTestId("fry");
    expect(fries).toHaveLength(60);
    for (const fry of fries) {
      expect(fry).toHaveClass("bg-fry", "border-line", "border-ink", "motion-safe:animate-fry-fall");
    }
  });

  test("the rain is gone after 3 seconds", () => {
    jest.useFakeTimers();
    render(<FryRain />);
    act(() => {
      jest.advanceTimersByTime(2999);
    });
    expect(screen.getByTestId("fry-rain")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
  });

  test("every fry has landed before the rain is removed", () => {
    render(<FryRain />);

    for (const fry of screen.getAllByTestId("fry")) {
      const { animationDelay, animationDuration } = fry.style;
      expect(parseFloat(animationDelay) + parseFloat(animationDuration)).toBeLessThanOrEqual(3000);
    }
  });

  test("the rain covers the whole screen without adding a scrollbar", () => {
    render(<FryRain />);

    expect(screen.getByTestId("fry-rain")).toHaveClass("fixed", "inset-0", "overflow-hidden");
  });

  test("the rain lets every click through", () => {
    render(<FryRain />);

    expect(screen.getByTestId("fry-rain")).toHaveClass("pointer-events-none");
  });

  test("the rain is not read aloud", () => {
    render(<FryRain />);

    expect(screen.getByTestId("fry-rain")).toHaveAttribute("aria-hidden", "true");
  });

  test("no rain shows when motion is reduced", () => {
    render(<FryRain />);

    expect(screen.getByTestId("fry-rain")).toHaveClass("motion-reduce:hidden");
  });
});
