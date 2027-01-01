import { fireEvent, render, screen } from "@testing-library/react";
import { CategoryChips } from "./CategoryChips";

const friesAndSauces = [
  { id: "fries", name: "Fries" },
  { id: "sauces", name: "Sauces" },
];

describe("CategoryChips", () => {
  test("the chips form a group named Categories", () => {
    render(<CategoryChips categories={friesAndSauces} selectedCategoryId={null} onSelect={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Categories" })).toBeInTheDocument();
  });

  test("All comes before one chip per category", () => {
    render(<CategoryChips categories={friesAndSauces} selectedCategoryId={null} onSelect={vi.fn()} />);

    const chips = screen.getAllByRole("button");
    expect(chips.map((chip) => chip.textContent)).toEqual(["All", "Fries", "Sauces"]);
  });

  test("only the chip of the selected category is filled with ink and pressed", () => {
    render(<CategoryChips categories={friesAndSauces} selectedCategoryId="sauces" onSelect={vi.fn()} />);

    const selectedChip = screen.getByRole("button", { name: "Sauces", pressed: true });
    expect(selectedChip).toHaveClass("bg-ink", "text-page", "border-line", "border-ink", "shadow-hard-sm");
    expect(screen.getByRole("button", { name: "Fries", pressed: false })).toHaveClass("bg-block", "text-ink");
    expect(screen.getByRole("button", { name: "All", pressed: false })).toHaveClass("bg-block", "text-ink");
  });

  test("with no selected category, All is the selected chip", () => {
    render(<CategoryChips categories={friesAndSauces} selectedCategoryId={null} onSelect={vi.fn()} />);

    expect(screen.getByRole("button", { name: "All", pressed: true })).toHaveClass("bg-ink", "text-page");
  });

  test("a click on a chip selects its category, and a click on All selects none", () => {
    const onSelect = vi.fn();
    render(<CategoryChips categories={friesAndSauces} selectedCategoryId="fries" onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: "Sauces" }));
    fireEvent.click(screen.getByRole("button", { name: "All" }));

    expect(onSelect.mock.calls).toEqual([["sauces"], [null]]);
  });
});
