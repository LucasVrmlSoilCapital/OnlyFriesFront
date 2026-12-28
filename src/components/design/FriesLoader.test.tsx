import { render, screen } from "@testing-library/react";
import { FriesLoader } from "./FriesLoader";

describe("FriesLoader", () => {
  test("the loader is a status named Chargement", () => {
    render(<FriesLoader />);

    expect(screen.getByRole("status", { name: "Chargement" })).toBeInTheDocument();
  });

  test("the loader shows three yellow fries with the ink outline", () => {
    render(<FriesLoader />);

    const fries = screen.getAllByTestId("fry");
    expect(fries).toHaveLength(3);
    for (const fry of fries) {
      expect(fry).toHaveClass("bg-page", "border-line", "border-ink", "h-9");
    }
  });

  test("the fries jump one after the other, only when motion is not reduced", () => {
    render(<FriesLoader />);

    const [first, second, third] = screen.getAllByTestId("fry");
    expect(first).toHaveClass("motion-safe:animate-fry-jump");
    expect(second).toHaveClass("motion-safe:animate-fry-jump", "motion-safe:[animation-delay:150ms]");
    expect(third).toHaveClass("motion-safe:animate-fry-jump", "motion-safe:[animation-delay:300ms]");
  });
});
