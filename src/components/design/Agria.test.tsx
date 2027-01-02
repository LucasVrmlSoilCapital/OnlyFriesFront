import { render, screen } from "@testing-library/react";
import { Agria } from "./Agria";

describe("Agria", () => {
  test("she is announced as an image of the friterie's owner with her arms crossed", () => {
    render(<Agria />);

    expect(screen.getByRole("img", { name: "Agria, the owner of the friterie, arms crossed" })).toBeInTheDocument();
  });
});
