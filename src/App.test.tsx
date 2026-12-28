import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./api/supabase", () => ({ supabase: {} }));
jest.mock("./contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: unknown }) => children,
  useAuth: () => ({ user: null, loading: false }),
}));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
const mockPath = "/design";
jest.mock(
  "react-router-dom",
  () => ({
    Routes: ({ children }: { children: { props: { path: string; element: unknown } }[] }) =>
      children.find((route) => route.props.path === mockPath)?.props.element ?? null,
    Route: () => null,
    Navigate: ({ to }: { to: string }) => `Redirection vers ${to}`,
    useLocation: () => ({ pathname: mockPath }),
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

describe("App", () => {
  test("a person who is not signed in can open the /design page", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Les styles d'OnlyFries" })).toBeInTheDocument();
  });
});
