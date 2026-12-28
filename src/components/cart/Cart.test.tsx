import { fireEvent, render, screen, within } from "@testing-library/react";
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
  test("the cart bar shows the number of items and the total with the service fee", () => {
    const twoFries = { ...friesAt3Euros, quantity: 2 };

    render(<Cart user={{ id: "ada" }} cart={[twoFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByRole("button", { name: /Voir le panier/ })).toHaveTextContent("2 articles6.10€");
  });

  test("the total of the cart panel includes the service fee", () => {
    const twoFries = { ...friesAt3Euros, quantity: 2 };

    render(<Cart user={{ id: "ada" }} cart={[twoFries]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(within(screen.getByRole("region", { name: "Mon panier" })).getByText("6.10€")).toBeInTheDocument();
  });

  test("the cart bar of an empty cart shows no article and no service fee", () => {
    render(<Cart user={{ id: "ada" }} cart={[]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    expect(screen.getByRole("button", { name: /Voir le panier/ })).toHaveTextContent("0 article0.00€");
  });

  test("a tap on the cart bar opens the cart, and the close button closes it", () => {
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);
    const cartBar = screen.getByRole("button", { name: /Voir le panier/ });

    const cartPanel = screen.getByRole("region", { name: "Mon panier" });

    fireEvent.click(cartBar);

    // Jest ne charge pas Tailwind : la classe est le seul signe que le panneau est affiché
    expect(cartBar).toHaveAttribute("aria-expanded", "true");
    expect(cartPanel).not.toHaveClass("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Fermer le panier" }));

    expect(cartBar).toHaveAttribute("aria-expanded", "false");
    expect(cartPanel).toHaveClass("hidden");
  });

  test("validating a paid order says it can no longer be edited", async () => {
    (setItems as jest.Mock).mockRejectedValue(new PaidOrderLockedError());
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Votre commande est déjà payée, elle n'est plus modifiable."
    );
  });
});
