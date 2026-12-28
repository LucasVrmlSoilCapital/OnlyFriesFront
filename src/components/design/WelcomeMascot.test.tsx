import { render, screen } from "@testing-library/react";
import { WelcomeMascot } from "./WelcomeMascot";

describe("WelcomeMascot", () => {
  test("the mascot is announced as an image of it waving", () => {
    render(<WelcomeMascot />);

    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
  });

  test("only the raised arm waves, around its shoulder, when motion is not reduced", () => {
    render(<WelcomeMascot />);

    expect(screen.getByTestId("arm-right")).toHaveClass("origin-[180px_230px]", "motion-safe:animate-arm-wave");
    expect(screen.getByTestId("arm-left")).not.toHaveAttribute("class");
  });
});
