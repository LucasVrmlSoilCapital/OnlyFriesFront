import { fireEvent, render, screen } from "@testing-library/react";
import { NotFoundPage } from "./NotFoundPage";

const mockNavigate = vi.fn();

vi.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  })
);

describe("NotFoundPage", () => {
  test("a yellow page says the address does not exist, with the lost mascot and no 404", () => {
    render(<NotFoundPage />);

    expect(screen.getByRole("heading", { name: "This page does not exist" })).toBeInTheDocument();
    expect(screen.getByText("Check the address or go back to the start page.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bintje is lost" })).toBeInTheDocument();
    expect(screen.getByTestId("question-mark")).toHaveClass("motion-safe:animate-question-mark-tilt");
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.queryByText(/404/)).not.toBeInTheDocument();
  });

  test("the button goes to the start page", () => {
    render(<NotFoundPage />);

    fireEvent.click(screen.getByRole("button", { name: "Back to the start page" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
