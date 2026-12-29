import { fireEvent, render, screen } from "@testing-library/react";
import { NotFoundPage } from "./NotFoundPage";

const mockNavigate = jest.fn();

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

describe("NotFoundPage", () => {
  test("a yellow page says the address does not exist, with the lost mascot and no 404", () => {
    render(<NotFoundPage />);

    expect(screen.getByRole("heading", { name: "Cette page n'existe pas" })).toBeInTheDocument();
    expect(screen.getByText("Vérifiez l'adresse ou repartez de l'accueil.")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bintje a perdu son chemin" })).toBeInTheDocument();
    expect(screen.getByTestId("question-mark")).toHaveClass("motion-safe:animate-question-mark-tilt");
    expect(screen.getByTestId("message-screen")).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(screen.queryByText(/404/)).not.toBeInTheDocument();
  });

  test("the button goes to the start page", () => {
    render(<NotFoundPage />);

    fireEvent.click(screen.getByRole("button", { name: "Retour à l'accueil" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });
});
