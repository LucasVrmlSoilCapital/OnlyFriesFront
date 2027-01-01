import { fireEvent, render, screen } from "@testing-library/react";
import { Tile } from "./Tile";
import { runTestsInFrench } from "../../testLanguage";

runTestsInFrench();

describe("Tile", () => {
  test("the tile shows the name of the item and its price on a sticker", () => {
    render(<Tile name="Grand cornet" price={3.3} onAdd={vi.fn()} />);

    expect(screen.getByText("Grand cornet")).toBeInTheDocument();
    expect(screen.getByText("3,30 €")).toHaveClass("rounded-sticker", "border-line", "border-ink", "font-display");
  });

  test("the add button is named after the item and a click on it adds it", () => {
    const onAdd = vi.fn();
    render(<Tile name="Grand cornet" price={3.3} onAdd={onAdd} />);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter Grand cornet" }));

    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  test("the options of the item are shown under its name, in note size", () => {
    render(<Tile name="Chicken burger" options="Suppléments au choix" price={4} onAdd={vi.fn()} />);

    expect(screen.getByText("Suppléments au choix")).toHaveClass("text-note");
    expect(screen.getByRole("article")).toHaveTextContent("Chicken burgerSuppléments au choix4,00 €");
  });

  test("the picture fills a paper frame, square on a phone and 4 by 3 from 640px", () => {
    render(<Tile name="Grand cornet" price={3.3} imageUrl="/food-cornet.webp" onAdd={vi.fn()} />);

    const frame = screen.getByTestId("tile-frame");
    expect(frame).toHaveClass("bg-paper", "h-16", "w-16", "sm:aspect-[4/3]", "sm:w-auto", "sm:h-auto");
    expect(screen.getByTestId("tile-picture")).toHaveAttribute("src", "/food-cornet.webp");
    expect(screen.getByTestId("tile-picture")).toHaveClass("h-full", "w-full", "object-cover");
  });

  test("an item with no picture keeps the same frame, filled by the faded mascot", () => {
    render(<Tile name="Grand cornet" price={3.3} onAdd={vi.fn()} />);

    const frame = screen.getByTestId("tile-frame");
    expect(frame).toHaveClass("bg-paper", "h-16", "w-16", "sm:aspect-[4/3]", "sm:w-auto", "sm:h-auto");
    expect(screen.queryByTestId("tile-picture")).not.toBeInTheDocument();
    expect(screen.getByTestId("tile-no-picture")).toHaveAttribute("src", "/mascot/rest.svg");
    expect(screen.getByTestId("tile-no-picture")).toHaveClass("object-contain", "opacity-40");
  });

  test("the item is one row under 640px wide and a tile from there, with the outline and the hard shadow", () => {
    render(<Tile name="Grand cornet" price={3.3} onAdd={vi.fn()} />);

    expect(screen.getByRole("article", { name: "Grand cornet" })).toHaveClass(
      "grid-cols-[auto_1fr_auto_auto]",
      "sm:grid-cols-[1fr_auto]",
      "rounded-block",
      "border-line",
      "border-ink",
      "bg-block",
      "shadow-hard"
    );
  });
});
