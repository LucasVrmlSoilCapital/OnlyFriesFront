import { render, screen } from "@testing-library/react";
import { UserOrderCard } from "./UserOrderCard";

const friesAt3Euros = {
  id: 1,
  uuid_fritzy: "fries",
  name: "Moyen ravier",
  price: 3,
  number: 1,
  comment: "",
  price_total: 3,
  extras: [],
};

describe("UserOrderCard", () => {
  test("the card total includes the service fee, shown on its own line", () => {
    render(
      <UserOrderCard userEmail="ada@example.com" userName="Ada" userId="ada" items={[friesAt3Euros]} serviceFee={0.1} />
    );

    expect(screen.getByText("Frais de service Fritzy")).toBeInTheDocument();
    expect(screen.getByText("0.10€")).toBeInTheDocument();
    expect(screen.getByText("3.10€")).toBeInTheDocument();
  });

  test("the card shows no service fee line when the fee is zero", () => {
    render(
      <UserOrderCard userEmail="ada@example.com" userName="Ada" userId="ada" items={[friesAt3Euros]} serviceFee={0} />
    );

    expect(screen.queryByText("Frais de service Fritzy")).not.toBeInTheDocument();
  });
});
