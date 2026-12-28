import { render, screen } from "@testing-library/react";
import { CartSummary } from "./CartSummary";

describe("CartSummary", () => {
  test("the summary shows the service fee on its own line and does not add it to the total again", () => {
    render(<CartSummary totalWithServiceFee={3.1} serviceFee={0.1} onOrder={() => {}} isLoadingOrder={false} />);

    expect(screen.getByText("Frais de service Fritzy")).toBeInTheDocument();
    expect(screen.getByText("0.10€")).toBeInTheDocument();
    expect(screen.getByText("3.10€")).toBeInTheDocument();
  });

  test("the summary shows no service fee line when the fee is zero", () => {
    render(<CartSummary totalWithServiceFee={3} serviceFee={0} onOrder={() => {}} isLoadingOrder={false} />);

    expect(screen.queryByText("Frais de service Fritzy")).not.toBeInTheDocument();
    expect(screen.getByText("3.00€")).toBeInTheDocument();
  });
});
