import { fireEvent, render, screen, within } from "@testing-library/react";
import { AuthPage } from "./AuthPage";

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();

jest.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: null, signIn: mockSignIn, signUp: mockSignUp }),
}));

const mockNavigate = jest.fn();
let mockLocationState: { pathAfterLogin: string } | null;

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: mockLocationState }),
  }),
  { virtual: true }
);

const authBlock = (title: string) => within(screen.getByRole("region", { name: title }));

const switchToSignUp = () => fireEvent.click(screen.getByRole("button", { name: "Pas de compte ? S'inscrire" }));

describe("AuthPage", () => {
  beforeEach(() => {
    mockLocationState = null;
  });

  test("the sign-in block holds the hungry mascot, the title, its text, the fields, the button and the link to sign up", () => {
    render(<AuthPage />);

    const block = authBlock("Connexion");
    expect(block.getByTestId("auth-mascot")).toHaveAttribute("src", "/mascot/hungry.svg");
    expect(block.getByRole("heading", { level: 1 })).toHaveTextContent("Connexion");
    expect(block.getByText("Connectez-vous pour commander.")).toBeInTheDocument();
    expect(block.getByLabelText("Adresse email")).toHaveAttribute("type", "email");
    expect(block.getByLabelText("Mot de passe")).toHaveAttribute("type", "password");
    expect(block.getByRole("button", { name: "Se connecter" })).toHaveAttribute("type", "submit");
    expect(block.getByRole("button", { name: "Pas de compte ? S'inscrire" })).toHaveAttribute("type", "button");
    expect(screen.queryByText("ou")).not.toBeInTheDocument();
  });

  test("the page is yellow, also under the awning trim of the top bar", () => {
    const { container } = render(<AuthPage />);

    expect(container.firstChild).toHaveClass("-mt-6", "bg-page", "pt-6");
  });

  test("the link switches to sign-up, with its title, text, button and the link back to sign in", () => {
    render(<AuthPage />);

    switchToSignUp();

    const block = authBlock("Créer un compte");
    expect(block.getByRole("heading", { level: 1 })).toHaveTextContent("Créer un compte");
    expect(block.getByText("Créez votre compte pour commander.")).toBeInTheDocument();
    expect(block.getByRole("button", { name: "S'inscrire" })).toHaveAttribute("type", "submit");
    expect(block.getByRole("button", { name: "Déjà un compte ? Se connecter" })).toHaveAttribute("type", "button");
  });
});
