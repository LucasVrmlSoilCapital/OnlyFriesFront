import { render, screen } from "@testing-library/react";
import { CartSummary } from "./CartSummary";

describe("CartSummary", () => {
  test("the total adds the service fee to the items, and the fee has its own line", () => {
    render(<CartSummary itemsTotal={3} serviceFee={0.1} onOrder={() => {}} isLoadingOrder={false} />);

    expect(screen.getByText("Frais de service Fritzy")).toBeInTheDocument();
    expect(screen.getByText("0.10€")).toBeInTheDocument();
    expect(screen.getByText("3.10€")).toBeInTheDocument();
  });

  test("the summary shows no service fee line when the fee is zero", () => {
    render(<CartSummary itemsTotal={3} serviceFee={0} onOrder={() => {}} isLoadingOrder={false} />);

    expect(screen.queryByText("Frais de service Fritzy")).not.toBeInTheDocument();
    expect(screen.getByText("3.00€")).toBeInTheDocument();
  });
});
