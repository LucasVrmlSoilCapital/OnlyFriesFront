import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AuthApiError, AuthWeakPasswordError } from "@supabase/supabase-js";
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

const camille = { email: "camille@example.com", password: "frites" };

const wrongCredentialsError = new AuthApiError("Invalid login credentials", 400, "invalid_credentials");

const emailAlreadyUsedError = new AuthApiError("User already registered", 422, "user_already_exists");

const submitAs = (buttonName: "Se connecter" | "S'inscrire", { email, password }: typeof camille) => {
  fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
};

const noAnswer = () => new Promise(() => {});

const emailToConfirmMessage = "Compte créé. Confirmez votre adresse depuis l'email reçu, puis connectez-vous.";

describe("AuthPage", () => {
  beforeEach(() => {
    mockLocationState = null;
  });

  test("the sign-in block holds the hungry mascot, the title, its text, the fields, the button and the link to sign up", () => {
    render(<AuthPage />);

    const block = within(screen.getByRole("region", { name: "Connexion" }));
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
    render(<AuthPage />);

    expect(screen.getByTestId("auth-page")).toHaveClass("-mt-6", "bg-page", "pt-6");
  });

  test("the link switches to sign-up, with its title, text, button and the link back to sign in", () => {
    render(<AuthPage />);

    switchToSignUp();

    const block = within(screen.getByRole("region", { name: "Créer un compte" }));
    expect(block.getByRole("heading", { level: 1 })).toHaveTextContent("Créer un compte");
    expect(block.getByText("Créez votre compte pour commander.")).toBeInTheDocument();
    expect(block.getByRole("button", { name: "S'inscrire" })).toHaveAttribute("type", "submit");
    expect(block.getByRole("button", { name: "Déjà un compte ? Se connecter" })).toHaveAttribute("type", "button");
  });

  test("a person who signs in lands on the page first asked for", async () => {
    mockLocationState = { pathAfterLogin: "/session/FRITE7" };
    mockSignIn.mockResolvedValue({ error: null });
    render(<AuthPage />);

    submitAs("Se connecter", camille);

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(mockSignIn).toHaveBeenCalledWith(camille.email, camille.password);
  });

  test("a person who creates an account is signed in and lands on the page first asked for", async () => {
    mockLocationState = { pathAfterLogin: "/session/FRITE7" };
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: null });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(mockSignUp).toHaveBeenCalledWith(camille.email, camille.password);
    expect(mockSignIn).toHaveBeenCalledWith(camille.email, camille.password);
  });

  test("a failed sign-in shows a red banner in the block, never the message of Supabase", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);

    submitAs("Se connecter", camille);

    const banner = await authBlock("Connexion").findByRole("alert");
    expect(banner).toHaveTextContent("Email ou mot de passe incorrect.");
    expect(screen.queryByText(wrongCredentialsError.message)).not.toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("an email already used shows its error under the email field", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    await waitFor(() =>
      expect(screen.getByLabelText("Adresse email")).toHaveAccessibleDescription("Un compte existe déjà avec cet email.")
    );
    expect(screen.getByLabelText("Mot de passe")).not.toHaveAccessibleDescription();
    expect(screen.queryByText(emailAlreadyUsedError.message)).not.toBeInTheDocument();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  test("a password that is too short shows the minimum length under the password field", async () => {
    mockSignUp.mockResolvedValue({
      error: new AuthWeakPasswordError("Password should be at least 6 characters.", 422, ["length"]),
    });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    await waitFor(() =>
      expect(screen.getByLabelText("Mot de passe")).toHaveAccessibleDescription(
        "Le mot de passe doit compter au moins 6 caractères."
      )
    );
    expect(screen.getByLabelText("Adresse email")).not.toHaveAccessibleDescription();
    expect(screen.queryByText("Password should be at least 6 characters.")).not.toBeInTheDocument();
  });

  test("a password refused for another reason than its length shows the general sign-up banner", async () => {
    mockSignUp.mockResolvedValue({ error: new AuthWeakPasswordError("Password is known to be weak.", 422, ["pwned"]) });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    const banner = await authBlock("Créer un compte").findByRole("alert");
    expect(banner).toHaveTextContent("Le compte n'a pas pu être créé. Réessayez.");
    expect(screen.getByLabelText("Mot de passe")).not.toHaveAccessibleDescription();
  });

  test("any other sign-up failure shows a red banner in the block, never the message of Supabase", async () => {
    mockSignUp.mockResolvedValue({ error: new AuthApiError("Signups not allowed for this instance", 422, "signup_disabled") });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    const banner = await authBlock("Créer un compte").findByRole("alert");
    expect(banner).toHaveTextContent("Le compte n'a pas pu être créé. Réessayez.");
    expect(screen.queryByText("Signups not allowed for this instance")).not.toBeInTheDocument();
  });

  test("an account created without being signed in shows a neutral banner asking to confirm the email", async () => {
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: new AuthApiError("Email not confirmed", 400, "email_not_confirmed") });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    expect(await authBlock("Créer un compte").findByText(emailToConfirmMessage)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Email not confirmed")).not.toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the banner of a failed sign-in leaves at the next try", async () => {
    mockSignIn.mockResolvedValueOnce({ error: wrongCredentialsError });
    mockSignIn.mockImplementation(noAnswer);
    render(<AuthPage />);
    submitAs("Se connecter", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a field error leaves at the next try", async () => {
    mockSignUp.mockResolvedValueOnce({ error: emailAlreadyUsedError });
    mockSignUp.mockImplementation(noAnswer);
    render(<AuthPage />);
    switchToSignUp();
    submitAs("S'inscrire", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).not.toHaveAccessibleDescription();
  });

  test("a banner leaves when the person switches mode", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    submitAs("Se connecter", camille);
    await screen.findByRole("alert");

    switchToSignUp();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a field error leaves when the person switches mode", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();
    submitAs("S'inscrire", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Déjà un compte ? Se connecter" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Adresse email")).not.toHaveAccessibleDescription();
  });

  test("the block shakes when a sign-in fails, only when motion is not reduced", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    const block = screen.getByRole("region", { name: "Connexion" });
    expect(block).not.toHaveClass("motion-safe:animate-shake");

    submitAs("Se connecter", camille);

    await screen.findByRole("alert");
    expect(block).toHaveClass("motion-safe:animate-shake");
  });

  test("the block shakes again at each failed sign-in", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    const block = screen.getByRole("region", { name: "Connexion" });
    submitAs("Se connecter", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(block).not.toHaveClass("motion-safe:animate-shake");
    await screen.findByRole("alert");
    expect(block).toHaveClass("motion-safe:animate-shake");
  });

  test("the block does not shake when a sign-up fails", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("S'inscrire", camille);

    await screen.findByRole("alert");
    expect(screen.getByRole("region", { name: "Créer un compte" })).not.toHaveClass("motion-safe:animate-shake");
  });
});
