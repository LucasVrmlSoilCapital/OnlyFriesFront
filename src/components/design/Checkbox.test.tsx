import { fireEvent, render, screen } from "@testing-library/react";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  test("the box is found by its label, and a click on the label calls onChange", () => {
    const onChange = jest.fn();
    render(<Checkbox label="C'est la maison qui offre" checked={false} onChange={onChange} />);

    fireEvent.click(screen.getByText("C'est la maison qui offre"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox", { name: "C'est la maison qui offre" })).toBeInTheDocument();
  });

  test("a checked box shows a check mark on an ink background", () => {
    render(<Checkbox label="C'est la maison qui offre" checked onChange={() => {}} />);

    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("checkbox")).toHaveClass("peer", "checked:bg-ink");
    expect(screen.getByTestId("check-mark")).toHaveClass("hidden", "peer-checked:block");
  });
});
