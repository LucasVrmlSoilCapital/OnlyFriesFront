import { fireEvent, render, screen } from "@testing-library/react";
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
  test("validating a paid order says it can no longer be edited", async () => {
    (setItems as jest.Mock).mockRejectedValue(new PaidOrderLockedError());
    render(<Cart user={{ id: "ada" }} cart={[friesAt3Euros]} onRemove={() => {}} isLoading={false} serviceFee={0.1} />);

    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Votre commande est déjà payée, elle n'est plus modifiable."
    );
  });
});
