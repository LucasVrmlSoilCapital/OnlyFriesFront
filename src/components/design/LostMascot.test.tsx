import { render, screen } from "@testing-library/react";
import { LostMascot } from "./LostMascot";

describe("LostMascot", () => {
  test("the mascot is announced as an image of a lost mascot", () => {
    render(<LostMascot />);

    expect(screen.getByRole("img", { name: "Bintje a perdu son chemin" })).toBeInTheDocument();
  });

  test("the question mark tilts around its dot in a loop, when motion is not reduced", () => {
    render(<LostMascot />);

    expect(screen.getByTestId("question-mark")).toHaveClass("origin-[246px_78px]", "motion-safe:animate-question-mark-tilt");
  });
});
