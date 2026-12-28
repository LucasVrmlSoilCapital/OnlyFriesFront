import { fireEvent, render, screen } from "@testing-library/react";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  test("the box is found by its label, and a click on the label calls onChange", () => {
    const onChange = jest.fn();
    render(<Checkbox label="Payé par la boîte" checked={false} onChange={onChange} />);

    fireEvent.click(screen.getByText("Payé par la boîte"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox", { name: "Payé par la boîte" })).toBeInTheDocument();
  });

  test("a checked box shows a check mark on an ink background", () => {
    render(<Checkbox label="Payé par la boîte" checked onChange={() => {}} />);

    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByRole("checkbox")).toHaveClass("peer", "checked:bg-ink");
    expect(screen.getByTestId("check-mark")).toHaveClass("hidden", "peer-checked:block");
  });
});
