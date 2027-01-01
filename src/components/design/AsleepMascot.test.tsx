import { render, screen } from "@testing-library/react";
import { AsleepMascot } from "./AsleepMascot";

describe("AsleepMascot", () => {
  test("the mascot is announced as an image of it sleeping", () => {
    render(<AsleepMascot />);

    expect(screen.getByRole("img", { name: "Bintje is sleeping" })).toBeInTheDocument();
  });

  test("the z z z rise in a loop, when motion is not reduced", () => {
    render(<AsleepMascot />);

    expect(screen.getByTestId("zzz")).toHaveClass("motion-safe:animate-zzz-rise");
  });
});
