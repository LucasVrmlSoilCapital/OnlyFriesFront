import { render, screen } from "@testing-library/react";
import { PaidSticker } from "./PaidSticker";

describe("PaidSticker", () => {
  test("the sticker says Paid", () => {
    render(<PaidSticker animation="none" />);

    expect(screen.getByText("Paid")).toBeInTheDocument();
  });
});
