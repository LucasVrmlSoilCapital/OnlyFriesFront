import { render, screen } from "@testing-library/react";
import { OrderReceipt } from "./OrderReceipt";
import { renderIn } from "../../testLanguage";

const friesWithOnions = (choiceName: { [lang: string]: string }, groupName: { [lang: string]: string }) => ({
  id: 1,
  uuid_fritzy: "small-fries",
  name: "Petit ravier",
  price: 3,
  number: 1,
  comment: "",
  price_total: 3,
  extras: [
    {
      group_uuid: "toppings",
      group_name: groupName,
      option_uuid: "toppings",
      selection_id: 1,
      choice_name: choiceName,
      qty: 1,
      price_unit: 0,
      price_total: 0,
    },
  ],
});

const receiptOf = (item: ReturnType<typeof friesWithOnions>) => (
  <OrderReceipt title="Order" personName="Camille" items={[item]} serviceFee={0} total={3} hasPaid={false} hasJustPaid={false} />
);

describe("the menu names of OrderReceipt", () => {
  test("in English, a choice and its group show their English names when the order holds them", () => {
    const item = friesWithOnions({ fr: "Oignons frits", en: "Fried onions" }, { fr: "Garnitures", en: "Toppings" });

    render(receiptOf(item));

    expect(screen.getByRole("listitem")).toHaveTextContent("Fried onions (Toppings)");
  });

  test("in English, a choice and its group show their French names when the order holds no English ones", () => {
    const item = friesWithOnions({ fr: "Oignons frits" }, { fr: "Garnitures" });

    render(receiptOf(item));

    expect(screen.getByRole("listitem")).toHaveTextContent("Oignons frits (Garnitures)");
  });

  test("in French, a choice and its group show their French names", () => {
    const item = friesWithOnions({ fr: "Oignons frits", en: "Fried onions" }, { fr: "Garnitures", en: "Toppings" });

    renderIn("fr", receiptOf(item));

    expect(screen.getByRole("listitem")).toHaveTextContent("Oignons frits (Garnitures)");
  });

  test("in French, the receipt of an order saved in English shows the English names it holds", () => {
    const item = friesWithOnions({ en: "Fried onions", fr: "Fried onions" }, { en: "Toppings", fr: "Toppings" });

    renderIn("fr", receiptOf(item));

    expect(screen.getByRole("listitem")).toHaveTextContent("Fried onions (Toppings)");
  });
});
