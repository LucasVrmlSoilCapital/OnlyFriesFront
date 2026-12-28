import { fireEvent, render, screen } from "@testing-library/react";
import { Field } from "./Field";

describe("Field", () => {
  test("the input is found by its label and calls onChange when its text changes", () => {
    const onChange = jest.fn();
    render(<Field label="Code de session" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText("Code de session"), { target: { value: "VIDE24" } });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("the hint is shown in note size and describes the input", () => {
    render(<Field label="Code de session" hint="Le code reçu du créateur." />);

    expect(screen.getByLabelText("Code de session")).toHaveAccessibleDescription("Le code reçu du créateur.");
    expect(screen.getByText("Le code reçu du créateur.")).toHaveClass("text-note");
  });

  test("the error is announced, describes the input after the hint and marks it invalid", () => {
    render(<Field label="Code de session" hint="Le code reçu du créateur." error="Aucune session avec ce code." />);

    const input = screen.getByLabelText("Code de session");
    expect(screen.getByRole("alert")).toHaveTextContent("Aucune session avec ce code.");
    expect(input).toHaveAccessibleDescription("Le code reçu du créateur. Aucune session avec ce code.");
    expect(input).toBeInvalid();
    expect(input).toHaveClass("border-alert");
  });

  test("the error message is white on alert, so it can sit on the page background", () => {
    render(<Field label="Code de session" error="Aucune session avec ce code." />);

    expect(screen.getByRole("alert")).toHaveClass("bg-alert", "text-white");
  });

  test("a disabled field cannot be typed in and takes the disabled colors", () => {
    render(<Field label="Code de session" disabled />);

    const input = screen.getByLabelText("Code de session");
    expect(input).toBeDisabled();
    expect(input).toHaveClass("disabled:bg-disabled", "disabled:text-disabled-ink");
  });
});
