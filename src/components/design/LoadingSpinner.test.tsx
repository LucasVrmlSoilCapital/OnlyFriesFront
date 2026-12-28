import { render, screen } from "@testing-library/react";
import { LoadingSpinner } from "./LoadingSpinner";

describe("LoadingSpinner", () => {
  test("the spinner is a status named Chargement", () => {
    render(<LoadingSpinner />);

    expect(screen.getByRole("status", { name: "Chargement" })).toBeInTheDocument();
  });

  test("the spinner is a turning ring in the color of the text around it", () => {
    render(<LoadingSpinner />);

    expect(screen.getByRole("status", { name: "Chargement" })).toHaveClass(
      "animate-spin",
      "rounded-full",
      "border-line",
      "border-current",
      "border-r-transparent"
    );
  });
});
