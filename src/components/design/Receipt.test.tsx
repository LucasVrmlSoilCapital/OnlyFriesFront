import { fireEvent, render, screen, within } from "@testing-library/react";
import { Receipt } from "./Receipt";
import { runTestsInFrench } from "../../testLanguage";

runTestsInFrench();

describe("Receipt", () => {
  test("the receipt shows its title", () => {
    render(<Receipt title="Mon panier" lines={[]} serviceFee={0} total={0} onRemoveLine={() => {}} />);

    expect(screen.getByRole("heading", { name: "Mon panier" })).toHaveClass("font-display");
  });

  test("each line shows its quantity, name, options under the name and price", () => {
    const lines = [
      { id: "a", quantity: 1, name: "Grand cornet", options: "Sans sel", linePrice: 3.3 },
      { id: "b", quantity: 2, name: "Brochette", linePrice: 9 },
    ];

    render(<Receipt title="Mon panier" lines={lines} serviceFee={0.1} total={12.4} onRemoveLine={() => {}} />);

    const [cornetLine, brochetteLine] = screen.getAllByRole("listitem");
    expect(cornetLine).toHaveTextContent("1×Grand cornetSans sel3,30 €");
    expect(within(cornetLine).getByText("Sans sel")).toHaveClass("block");
    expect(brochetteLine).toHaveTextContent("2×Brochette9,00 €");
  });

  test("the receipt shows the line of the Fritzy fee and the total", () => {
    const lines = [{ id: "a", quantity: 1, name: "Grand cornet", linePrice: 3.3 }];

    render(<Receipt title="Mon panier" lines={lines} serviceFee={0.1} total={5} onRemoveLine={() => {}} />);

    expect(screen.getByTestId("receipt-fee")).toHaveTextContent("Frais de service Fritzy0,10 €");
    // The given total differs from the sum of the lines and the fee: the receipt does not recompute it.
    expect(screen.getByTestId("receipt-total")).toHaveTextContent("Total5,00 €");
  });

  test("with a fee of zero, the receipt has no fee line", () => {
    const lines = [{ id: "a", quantity: 1, name: "Grand cornet", linePrice: 3.3 }];

    render(<Receipt title="Mon panier" lines={lines} serviceFee={0} total={3.3} onRemoveLine={() => {}} />);

    expect(screen.queryByTestId("receipt-fee")).not.toBeInTheDocument();
  });

  test("with no line, the hungry mascot and a short text replace the lines, the fee and the total", () => {
    render(<Receipt title="Mon panier" lines={[]} serviceFee={0.1} total={0.1} onRemoveLine={() => {}} />);

    expect(screen.getByTestId("receipt-mascot")).toHaveAttribute("src", "/mascot/hungry.svg");
    expect(screen.getByText("Votre panier est vide.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByTestId("receipt-fee")).not.toBeInTheDocument();
    expect(screen.queryByTestId("receipt-total")).not.toBeInTheDocument();
  });

  test("an empty receipt shows the given content under the empty-cart text", () => {
    render(<Receipt title="Mon panier" lines={[]} serviceFee={0} total={0} emptyContent={<button>Recommencer</button>} />);

    const button = screen.getByRole("button", { name: "Recommencer" });
    expect(screen.getByText("Votre panier est vide.").compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("a receipt with lines does not show the content given for an empty one", () => {
    const lines = [{ id: "a", quantity: 1, name: "Grand cornet", linePrice: 3.3 }];

    render(<Receipt title="Mon panier" lines={lines} serviceFee={0} total={3.3} emptyContent={<button>Recommencer</button>} />);

    expect(screen.queryByRole("button", { name: "Recommencer" })).not.toBeInTheDocument();
  });

  test("the receipt is white paper in till type, with a torn bottom edge and the outline around it", () => {
    render(<Receipt title="Mon panier" lines={[]} serviceFee={0} total={0} onRemoveLine={() => {}} />);

    expect(screen.getByTestId("receipt-paper")).toHaveClass("bg-paper", "font-till", "torn-bottom");
    expect(screen.getByRole("region", { name: "Mon panier" })).toHaveClass("drop-shadow-receipt");
  });

  test("each line ends with a × button, named after its item, that removes the line", () => {
    const lines = [
      { id: "a", quantity: 1, name: "Grand cornet", linePrice: 3.3 },
      { id: "b", quantity: 2, name: "Brochette", linePrice: 9 },
    ];
    const onRemoveLine = vi.fn();

    render(<Receipt title="Mon panier" lines={lines} serviceFee={0} total={12.3} onRemoveLine={onRemoveLine} />);

    const removeButton = screen.getByRole("button", { name: "Retirer Brochette" });
    fireEvent.click(removeButton);

    expect(screen.getAllByRole("listitem")[1]).toHaveTextContent(/9,00 €×$/);
    expect(onRemoveLine).toHaveBeenCalledWith("b");
  });

  test("a receipt that cannot be changed has no × button", () => {
    const lines = [{ id: "a", quantity: 1, name: "Grand cornet", linePrice: 3.3 }];

    render(<Receipt title="Ma commande" lines={lines} serviceFee={0} total={3.3} />);

    expect(screen.getByRole("listitem")).toHaveTextContent("1×Grand cornet3,30 €");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("the receipt shows the name of the person who ordered under its title", () => {
    render(<Receipt title="Ma commande" personName="Ada Lovelace" lines={[]} serviceFee={0} total={0} />);

    expect(screen.getByTestId("receipt-paper")).toHaveTextContent("Ma commandeAda Lovelace");
  });

  test("the receipt aligns its lines to the left, even inside a centred page", () => {
    render(<Receipt title="Mon panier" lines={[]} serviceFee={0} total={0} />);

    expect(screen.getByTestId("receipt-paper")).toHaveClass("text-left");
  });
});
