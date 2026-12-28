import { fireEvent, render, screen } from "@testing-library/react";
import { TooLatePage } from "./TooLatePage";

const mockNavigate = jest.fn();

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

describe("TooLatePage", () => {
  test("a yellow page tells the person the orders are closed, with the sad mascot", () => {
    render(<TooLatePage />);

    expect(screen.getByRole("heading", { name: "Trop tard, les commandes sont clôturées" })).toBeInTheDocument();
    expect(
      screen.getByText("La commande de cette session est déjà passée. Rejoignez la prochaine un peu plus tôt !")
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "La mascotte pleure, ses frites sont ramollies" })).toHaveAttribute(
      "src",
      "/mascot/sad.svg"
    );
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
  });

  test("the button goes to the start page", () => {
    render(<TooLatePage />);

    fireEvent.click(screen.getByRole("button", { name: "Retour à l'accueil" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
