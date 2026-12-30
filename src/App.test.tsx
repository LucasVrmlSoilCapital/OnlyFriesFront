import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

jest.mock("./api/supabase", () => ({ supabase: {} }));
jest.mock("./contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: unknown }) => children,
  useAuth: () => ({ user: mockUser, loading: mockIsAuthLoading, signOut: mockSignOut }),
}));

const camille = { id: "u-camille", email: "camille@example.com", user_metadata: { full_name: "Camille Dupont" } };
let mockUser: typeof camille | null;
let mockPath: string;
let mockIsAuthLoading: boolean;
const mockNavigate = jest.fn();
const mockSignOut = jest.fn();

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    Routes: ({ children }: { children: { props: { path: string; element: unknown } }[] }) =>
      children.find((route) => route.props.path === mockPath)?.props.element ?? null,
    Route: () => null,
    Navigate: ({ to }: { to: string }) => `Redirection vers ${to}`,
    useLocation: () => ({ pathname: mockPath }),
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

// Aucune route de ce test n'a ce chemin : la page reste vide et seule la barre du haut s'affiche.
const sessionPath = "/session/FRITE7";

describe("App", () => {
  beforeEach(() => {
    // jsdom n'a pas de matchMedia : ici l'écran peut jouer.
    window.matchMedia = () =>
      ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList;
    mockUser = null;
    mockIsAuthLoading = false;
  });

  test("a person who is not signed in can open the /design page", () => {
    mockPath = "/design";

    render(<App />);

    expect(screen.getByRole("heading", { name: "Les styles d'OnlyFries" })).toBeInTheDocument();
  });

  test("the top bar stays at the top of the screen when the page scrolls", () => {
    mockPath = sessionPath;

    render(<App />);

    expect(screen.getByTestId("app-top-bar")).toHaveClass("sticky", "top-0");
  });

  test("a click on the mascot and name goes to the start page", () => {
    mockPath = sessionPath;
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "OnlyFries" }));

    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  test("on a page of a session, the bar shows the code, and a click on it copies the link of the session", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    mockPath = "/session/FRITE7/confirmation";
    render(<App />);
    expect(screen.getByRole("banner")).toHaveTextContent("FRITE7");

    fireEvent.click(screen.getByRole("button", { name: "Copier le lien de la session FRITE7" }));
    await screen.findByText("Copié !");

    expect(writeText).toHaveBeenCalledWith("http://localhost/session/FRITE7");
  });

  test("outside a session, the bar has no code and no copy button", () => {
    mockUser = camille;
    mockPath = "/unknown";

    render(<App />);

    expect(screen.queryByRole("button", { name: /Copier le lien/ })).not.toBeInTheDocument();
  });

  test("for a signed-in person, the account block shows the name and the email", () => {
    mockUser = camille;
    mockPath = sessionPath;
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    const block = screen.getByRole("group", { name: "Mon compte" });
    expect(block).toHaveTextContent("Camille Dupont");
    expect(block).toHaveTextContent("camille@example.com");
  });

  test("Se déconnecter signs the person out and goes to the start page", async () => {
    mockUser = camille;
    mockPath = sessionPath;
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Camille Dupont" }));

    fireEvent.click(screen.getByRole("button", { name: "Se déconnecter" }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/"));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test("for a person who is not signed in, the bar has no account button", () => {
    mockPath = "/unknown";

    render(<App />);

    expect(screen.getAllByRole("button")).toEqual([screen.getByRole("button", { name: "OnlyFries" })]);
  });

  test("for a signed-in person, / opens the command line on any page", () => {
    mockUser = camille;
    mockPath = "/unknown";
    render(<App />);

    fireEvent.keyDown(document.body, { key: "/" });

    expect(screen.getByRole("dialog", { name: "Ligne de commande" })).toBeInTheDocument();
  });

  test("for a person who is not signed in, / opens nothing", () => {
    mockPath = "/design";
    render(<App />);

    fireEvent.keyDown(document.body, { key: "/" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("while the app checks the sign-in, a yellow page shows the jumping fries in its centre and no route", () => {
    mockIsAuthLoading = true;
    mockPath = "/design";

    render(<App />);

    expect(screen.getByTestId("loading-screen")).toHaveClass("min-h-screen", "items-center", "justify-center", "bg-page");
    expect(screen.getByRole("status", { name: "Chargement" })).toBeInTheDocument();
    expect(screen.getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
