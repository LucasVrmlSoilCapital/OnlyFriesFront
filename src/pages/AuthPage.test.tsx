import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AuthApiError, AuthWeakPasswordError } from "@supabase/supabase-js";
import { AuthPage } from "./AuthPage";
import { renderIn } from "../testLanguage";

const mockSignIn = vi.fn();
const mockSignUp = vi.fn();

vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: null, signIn: mockSignIn, signUp: mockSignUp }),
}));

const mockNavigate = vi.fn();
let mockLocationState: { pathAfterLogin: string } | null;

vi.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: mockLocationState }),
  })
);

const authBlock = (title: string) => within(screen.getByRole("region", { name: title }));

const switchToSignUp = () => fireEvent.click(screen.getByRole("button", { name: "No account? Sign up" }));

const camille = { email: "camille@example.com", password: "frites" };

const wrongCredentialsError = new AuthApiError("Invalid login credentials", 400, "invalid_credentials");

const emailAlreadyUsedError = new AuthApiError("User already registered", 422, "user_already_exists");

const submitAs = (buttonName: "Sign in" | "Sign up", { email, password }: typeof camille) => {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
};

const switchToSignUpInFrench = () => fireEvent.click(screen.getByRole("button", { name: "Pas de compte\u00a0? S'inscrire" }));

const submitInFrench = (buttonName: "Se connecter" | "S'inscrire", { email, password }: typeof camille) => {
  fireEvent.change(screen.getByLabelText("Adresse email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
};

const noAnswer = () => new Promise(() => {});

const emailToConfirmMessage = "Account created. Confirm your address from the email you received, then sign in.";

describe("AuthPage", () => {
  beforeEach(() => {
    mockLocationState = null;
  });

  test("the sign-in block holds the hungry mascot, the title, its text, the fields, the button and the link to sign up", () => {
    render(<AuthPage />);

    const block = within(screen.getByRole("region", { name: "Sign in" }));
    expect(block.getByTestId("auth-mascot")).toHaveAttribute("src", "/mascot/hungry.svg");
    expect(block.getByRole("heading", { level: 1 })).toHaveTextContent("Sign in");
    expect(block.getByText("Sign in to order.")).toBeInTheDocument();
    expect(block.getByLabelText("Email address")).toHaveAttribute("type", "email");
    expect(block.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(block.getByRole("button", { name: "Sign in" })).toHaveAttribute("type", "submit");
    expect(block.getByRole("button", { name: "No account? Sign up" })).toHaveAttribute("type", "button");
    expect(screen.queryByText("or")).not.toBeInTheDocument();
  });

  test("the fields ask for an email address and a password", () => {
    render(<AuthPage />);

    expect(screen.getByLabelText("Email address")).toHaveAttribute("placeholder", "your@email.com");
    expect(screen.getByLabelText("Password")).toHaveAttribute("placeholder", "Your password");
  });

  test("while the answer is awaited, the button says it is loading", () => {
    mockSignIn.mockImplementation(noAnswer);
    render(<AuthPage />);

    submitAs("Sign in", camille);

    // The spinner inside the button is named Loading too.
    expect(screen.getByRole("button", { name: /Loading\.\.\./ })).toBeDisabled();
  });

  test("a failed sign-in is tagged ERROR", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);

    submitAs("Sign in", camille);

    expect(await screen.findByRole("alert")).toHaveTextContent("ERROR");
  });

  test("an account to confirm is tagged INFO", async () => {
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: new AuthApiError("Email not confirmed", 400, "email_not_confirmed") });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    expect(await authBlock("Create an account").findByText("INFO")).toBeInTheDocument();
  });

  test("in French, the button says it is loading in French", () => {
    mockSignIn.mockImplementation(noAnswer);
    renderIn("fr", <AuthPage />);

    submitInFrench("Se connecter", camille);

    expect(screen.getByRole("button", { name: /Chargement\.\.\./ })).toBeDisabled();
  });

  test("in French, an email already used is explained in French", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    renderIn("fr", <AuthPage />);
    switchToSignUpInFrench();

    submitInFrench("S'inscrire", camille);

    expect(await screen.findByText("Un compte existe déjà avec cet email.")).toBeInTheDocument();
  });

  test("in French, a refused account is explained in French", async () => {
    mockSignUp.mockResolvedValue({ error: new AuthApiError("Signups not allowed for this instance", 422, "signup_disabled") });
    renderIn("fr", <AuthPage />);
    switchToSignUpInFrench();

    submitInFrench("S'inscrire", camille);

    expect(await screen.findByText("Le compte n'a pas pu être créé. Réessayez.")).toBeInTheDocument();
  });

  test("in French, an account to confirm is explained in French", async () => {
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: new AuthApiError("Email not confirmed", 400, "email_not_confirmed") });
    renderIn("fr", <AuthPage />);
    switchToSignUpInFrench();

    submitInFrench("S'inscrire", camille);

    expect(
      await screen.findByText("Compte créé. Confirmez votre adresse depuis l'email reçu, puis connectez-vous.")
    ).toBeInTheDocument();
  });

  test("in French, the sign-in block shows its texts in French", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    renderIn("fr", <AuthPage />);

    submitInFrench("Se connecter", camille);

    const block = authBlock("Connexion");
    expect(await block.findByRole("alert")).toHaveTextContent("ERREUREmail ou mot de passe incorrect.");
    expect(block.getByText("Connectez-vous pour commander.")).toBeInTheDocument();
    expect(block.getByLabelText("Adresse email")).toHaveAttribute("placeholder", "votre@email.com");
    expect(block.getByLabelText("Mot de passe")).toHaveAttribute("placeholder", "Votre mot de passe");
    expect(block.getByRole("button", { name: "Pas de compte\u00a0? S'inscrire" })).toBeInTheDocument();
  });

  test("in French, the sign-up block shows its texts in French", async () => {
    mockSignUp.mockResolvedValue({
      error: new AuthWeakPasswordError("Password should be at least 6 characters.", 422, ["length"]),
    });
    renderIn("fr", <AuthPage />);
    switchToSignUpInFrench();

    submitInFrench("S'inscrire", camille);

    const block = authBlock("Créer un compte");
    expect(await block.findByRole("alert")).toHaveTextContent("Le mot de passe doit compter au moins 6 caractères.");
    expect(block.getByText("Créez votre compte pour commander.")).toBeInTheDocument();
    expect(block.getByRole("button", { name: "Déjà un compte\u00a0? Se connecter" })).toBeInTheDocument();
  });

  test("the page is yellow, also under the awning trim of the top bar", () => {
    render(<AuthPage />);

    expect(screen.getByTestId("auth-page")).toHaveClass("-mt-6", "bg-page", "pt-6");
  });

  test("the link switches to sign-up, with its title, text, button and the link back to sign in", () => {
    render(<AuthPage />);

    switchToSignUp();

    const block = within(screen.getByRole("region", { name: "Create an account" }));
    expect(block.getByRole("heading", { level: 1 })).toHaveTextContent("Create an account");
    expect(block.getByText("Create your account to order.")).toBeInTheDocument();
    expect(block.getByRole("button", { name: "Sign up" })).toHaveAttribute("type", "submit");
    expect(block.getByRole("button", { name: "Already have an account? Sign in" })).toHaveAttribute("type", "button");
  });

  test("a person who signs in lands on the page first asked for", async () => {
    mockLocationState = { pathAfterLogin: "/session/FRITE7" };
    mockSignIn.mockResolvedValue({ error: null });
    render(<AuthPage />);

    submitAs("Sign in", camille);

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(mockSignIn).toHaveBeenCalledWith(camille.email, camille.password);
  });

  test("a person who creates an account is signed in and lands on the page first asked for", async () => {
    mockLocationState = { pathAfterLogin: "/session/FRITE7" };
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: null });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(mockSignUp).toHaveBeenCalledWith(camille.email, camille.password);
    expect(mockSignIn).toHaveBeenCalledWith(camille.email, camille.password);
  });

  test("a failed sign-in shows a red banner in the block, never the message of Supabase", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);

    submitAs("Sign in", camille);

    const banner = await authBlock("Sign in").findByRole("alert");
    expect(banner).toHaveTextContent("Wrong email or password.");
    expect(screen.queryByText(wrongCredentialsError.message)).not.toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("an email already used shows its error under the email field", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    await waitFor(() =>
      expect(screen.getByLabelText("Email address")).toHaveAccessibleDescription("An account with this email already exists.")
    );
    expect(screen.getByLabelText("Password")).not.toHaveAccessibleDescription();
    expect(screen.queryByText(emailAlreadyUsedError.message)).not.toBeInTheDocument();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  test("a password that is too short shows the minimum length under the password field", async () => {
    mockSignUp.mockResolvedValue({
      error: new AuthWeakPasswordError("Password should be at least 6 characters.", 422, ["length"]),
    });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    await waitFor(() =>
      expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
        "The password must have at least 6 characters."
      )
    );
    expect(screen.getByLabelText("Email address")).not.toHaveAccessibleDescription();
    expect(screen.queryByText("Password should be at least 6 characters.")).not.toBeInTheDocument();
  });

  test("a password refused for another reason than its length shows the general sign-up banner", async () => {
    mockSignUp.mockResolvedValue({ error: new AuthWeakPasswordError("Password is known to be weak.", 422, ["pwned"]) });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    const banner = await authBlock("Create an account").findByRole("alert");
    expect(banner).toHaveTextContent("The account could not be created. Try again.");
    expect(screen.getByLabelText("Password")).not.toHaveAccessibleDescription();
  });

  test("any other sign-up failure shows a red banner in the block, never the message of Supabase", async () => {
    mockSignUp.mockResolvedValue({ error: new AuthApiError("Signups not allowed for this instance", 422, "signup_disabled") });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    const banner = await authBlock("Create an account").findByRole("alert");
    expect(banner).toHaveTextContent("The account could not be created. Try again.");
    expect(screen.queryByText("Signups not allowed for this instance")).not.toBeInTheDocument();
  });

  test("an account created without being signed in shows a neutral banner asking to confirm the email", async () => {
    mockSignUp.mockResolvedValue({ error: null });
    mockSignIn.mockResolvedValue({ error: new AuthApiError("Email not confirmed", 400, "email_not_confirmed") });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    expect(await authBlock("Create an account").findByText(emailToConfirmMessage)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Email not confirmed")).not.toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the banner of a failed sign-in leaves at the next try", async () => {
    mockSignIn.mockResolvedValueOnce({ error: wrongCredentialsError });
    mockSignIn.mockImplementation(noAnswer);
    render(<AuthPage />);
    submitAs("Sign in", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a field error leaves at the next try", async () => {
    mockSignUp.mockResolvedValueOnce({ error: emailAlreadyUsedError });
    mockSignUp.mockImplementation(noAnswer);
    render(<AuthPage />);
    switchToSignUp();
    submitAs("Sign up", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).not.toHaveAccessibleDescription();
  });

  test("a banner leaves when the person switches mode", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    submitAs("Sign in", camille);
    await screen.findByRole("alert");

    switchToSignUp();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a field error leaves when the person switches mode", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();
    submitAs("Sign up", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Already have an account? Sign in" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).not.toHaveAccessibleDescription();
  });

  test("the block shakes when a sign-in fails, only when motion is not reduced", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    const block = screen.getByRole("region", { name: "Sign in" });
    expect(block).not.toHaveClass("motion-safe:animate-shake");

    submitAs("Sign in", camille);

    await screen.findByRole("alert");
    expect(block).toHaveClass("motion-safe:animate-shake");
  });

  test("the block shakes again at each failed sign-in", async () => {
    mockSignIn.mockResolvedValue({ error: wrongCredentialsError });
    render(<AuthPage />);
    const block = screen.getByRole("region", { name: "Sign in" });
    submitAs("Sign in", camille);
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(block).not.toHaveClass("motion-safe:animate-shake");
    await screen.findByRole("alert");
    expect(block).toHaveClass("motion-safe:animate-shake");
  });

  test("the block does not shake when a sign-up fails", async () => {
    mockSignUp.mockResolvedValue({ error: emailAlreadyUsedError });
    render(<AuthPage />);
    switchToSignUp();

    submitAs("Sign up", camille);

    await screen.findByRole("alert");
    expect(screen.getByRole("region", { name: "Create an account" })).not.toHaveClass("motion-safe:animate-shake");
  });
});
