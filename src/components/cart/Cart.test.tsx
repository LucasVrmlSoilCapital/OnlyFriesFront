import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Cart } from "./Cart";
import { setItems } from "../../api/orders";
import { PaidOrderLockedError } from "../../api/paidOrderLockedError";
import { CartItem } from "../../hooks/useCart";

jest.mock("../../api/orders");

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

const friesAt3Euros: CartItem = {
  uniqueId: "fries-1",
  quantity: 1,
  item: {
    id: "fries",
    name: { fr: "Moyen ravier" },
    price: { regular: 3, discounted: 3 },
    options: [],
    active: true,
    hidden: false,
    category: { id: "fries", name: { fr: "Frites" }, shorten: false },
    category_sort: "1",
    description: {},
    image: "",
    sort: "1",
  },
  selectedOptions: [],
};

describe("Cart", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test("the cart bar shows the number of items and the total with the service fee", () => {
    const twoFries = { ...friesAt3Euros, quantity: 2 };

    render(<Cart user={{ id: "ada" }} cart={[twoFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByRole("button", { name: /Voir le panier/ })).toHaveTextContent("2 articles6,10 €");
  });

  test("the total of the cart panel includes the service fee", () => {
    const twoFries = { ...friesAt3Euros, quantity: 2 };

    render(<Cart user={{ id: "ada" }} cart={[twoFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(within(screen.getByRole("region", { name: "Mon panier" })).getByText("6,10 €")).toBeInTheDocument();
  });

  test("the cart bar of an empty cart shows no article and no service fee", () => {
    render(<Cart user={{ id: "ada" }} cart={[]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByRole("button", { name: /Voir le panier/ })).toHaveTextContent("0 article0,00 €");
  });

  test("a tap on the cart bar opens the cart, and the close button closes it", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);
    const cartBar = screen.getByRole("button", { name: /Voir le panier/ });

    const cartPanel = screen.getByTestId("cart-panel");

    fireEvent.click(cartBar);

    // Jest ne charge pas Tailwind : la classe est le seul signe que le panneau est affiché
    expect(cartBar).toHaveAttribute("aria-expanded", "true");
    expect(cartPanel).not.toHaveClass("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Fermer le panier" }));

    expect(cartBar).toHaveAttribute("aria-expanded", "false");
    expect(cartPanel).toHaveClass("hidden");
  });

  test("the cart is the receipt Mon panier, with one line per cart line", () => {
    const burger: CartItem = {
      uniqueId: "burger-1",
      quantity: 2,
      item: { ...friesAt3Euros.item, id: "burger", name: { fr: "Chicken burger" }, price: { regular: 4, discounted: 4 } },
      selectedOptions: [
        { optionId: "sauce", optionName: "Sauce", choices: [{ choiceId: 1, choiceName: "Algérienne", price: 0 }] },
        {
          optionId: "extra",
          optionName: "Suppléments",
          choices: [
            { choiceId: 2, choiceName: "Deuxième viande", price: 2.5 },
            { choiceId: 3, choiceName: "Fromage", price: 0.5 },
          ],
        },
      ],
    };

    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros, burger]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    const receipt = screen.getByRole("region", { name: "Mon panier" });
    const [friesLine, burgerLine] = within(receipt).getAllByRole("listitem");
    expect(friesLine).toHaveTextContent("1×Moyen ravier3,00 €×");
    expect(burgerLine).toHaveTextContent("2×Chicken burgerAlgérienne, Deuxième viande, Fromage14,00 €×");
  });

  test("the cart shows the line of the service fee, which the total counts once", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByTestId("receipt-fee")).toHaveTextContent("Frais de service Fritzy0,10 €");
    expect(screen.getByTestId("receipt-total")).toHaveTextContent("Total3,10 €");
  });

  test("with a service fee of zero, the cart shows no fee line", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0} />);

    expect(screen.queryByTestId("receipt-fee")).not.toBeInTheDocument();
    expect(screen.getByTestId("receipt-total")).toHaveTextContent("Total3,00 €");
  });

  test("an empty cart shows the hungry mascot and no order button", () => {
    render(<Cart user={{ id: "ada" }} cart={[]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByTestId("receipt-mascot")).toHaveAttribute("src", "/mascot/hungry.svg");
    expect(screen.queryByRole("button", { name: "Valider ma commande" })).not.toBeInTheDocument();
  });

  test("× on a line of the receipt removes that line from the cart", () => {
    const onRemove = jest.fn();
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={onRemove} isLoading={false} serviceFee={0.1} />);

    fireEvent.click(screen.getByRole("button", { name: "Retirer Moyen ravier" }));

    expect(onRemove).toHaveBeenCalledWith("fries-1");
  });

  test("Valider ma commande sends the order and shows that it is sending", () => {
    // Une promesse jamais tenue : la commande est encore en cours d'envoi.
    (setItems as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    expect(setItems).toHaveBeenCalledWith("OPEN01", [expect.objectContaining({ uuid_fritzy: "fries", number: 1 })]);
    const sendingButton = screen.getByRole("button", { name: /Validation en cours/ });
    expect(sendingButton).toBeDisabled();
    expect(within(sendingButton).getByRole("status", { name: "Chargement" })).toBeInTheDocument();
  });

  test("under the order button, the cart says a new order replaces the previous one until payment", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    const orderButton = screen.getByRole("button", { name: "Valider ma commande" });
    const note = screen.getByText("Tant que vous n'avez pas payé, une nouvelle commande remplace la précédente.");
    expect(orderButton.compareDocumentPosition(note)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("while the session loads, an empty cart shows the loading spinner in place of the receipt", () => {
    render(<Cart user={{ id: "ada" }} cart={[]} onRemove={() => {}} isLoading serviceFee={0.1} />);

    expect(screen.getByRole("status", { name: "Chargement" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Mon panier" })).not.toBeInTheDocument();
  });

  test("under 1024px the open cart fills the screen, and from 1024px the cart stays at the right", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    // Jest ne charge pas Tailwind : les classes sont le seul signe de la mise en page.
    expect(screen.getByTestId("cart-panel")).toHaveClass("fixed", "inset-0", "lg:flex", "lg:left-auto", "lg:top-top-bar");
  });

  test("while the session loads, a cart with a line keeps showing its receipt", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading serviceFee={0.1} />);

    expect(screen.getByRole("region", { name: "Mon panier" })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Chargement" })).not.toBeInTheDocument();
  });

  test("validating a paid order says it can no longer be edited", async () => {
    (setItems as jest.Mock).mockRejectedValue(new PaidOrderLockedError());
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Votre commande est déjà payée, elle n'est plus modifiable."
    );
  });
  test("after an add, the count and the total of the cart bar bounce", () => {
    const addedFries = { ...friesAt3Euros, addRank: 1 };

    render(<Cart user={{ id: "ada" }} cart={[addedFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    const summary = screen.getByTestId("cart-bar-summary");
    expect(summary).toHaveTextContent("1 article3,10 €");
    expect(summary).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("the bounce ends after 400 ms, so showing the cart again does not replay it", () => {
    jest.useFakeTimers();
    const addedFries = { ...friesAt3Euros, addRank: 1 };
    render(<Cart user={{ id: "ada" }} cart={[addedFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    act(() => {
      jest.advanceTimersByTime(400);
    });

    const receiptLine = within(screen.getByRole("region", { name: "Mon panier" })).getByRole("listitem");
    expect(receiptLine).not.toHaveClass("motion-safe:animate-cart-bounce");
    expect(screen.getByTestId("cart-bar-summary")).not.toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("an add that raises the quantity of a line makes that line bounce", () => {
    const { rerender } = render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);
    const raisedFries = { ...friesAt3Euros, quantity: 2, addRank: 1 };

    rerender(<Cart user={{ id: "ada" }} cart={[raisedFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    const receiptLine = within(screen.getByRole("region", { name: "Mon panier" })).getByRole("listitem");
    expect(receiptLine).toHaveTextContent("2×Moyen ravier");
    expect(receiptLine).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("removing a line makes nothing bounce", () => {
    jest.useFakeTimers();
    const addedFries = { ...friesAt3Euros, addRank: 1 };
    const addedMayonnaise = { ...friesAt3Euros, uniqueId: "mayonnaise-1", addRank: 2 };
    const { rerender } = render(
      <Cart user={{ id: "ada" }} cart={[addedFries, addedMayonnaise]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />
    );
    act(() => {
      jest.advanceTimersByTime(400);
    });

    rerender(<Cart user={{ id: "ada" }} cart={[addedFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    const receiptLine = within(screen.getByRole("region", { name: "Mon panier" })).getByRole("listitem");
    expect(receiptLine).not.toHaveClass("motion-safe:animate-cart-bounce");
    expect(screen.getByTestId("cart-bar-summary")).not.toHaveClass("motion-safe:animate-cart-bounce");
  });

});
