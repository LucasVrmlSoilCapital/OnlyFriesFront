import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { chooseLanguage } from "./i18n";

vi.mock("./contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ user: { id: "camille" }, loading: false }),
}));

vi.mock("./components/layout", () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => children,
  AppTopBar: () => null,
}));

vi.mock("./components/game", () => ({ HiddenGameLauncher: () => null }));

// A page that shows a price and does not subscribe to the language itself.
vi.mock("./pages", async () => {
  const { formatPrice } = await import("./utils/formatPrice");
  const NoPage = () => null;
  return {
    StartPage: () => <p>{formatPrice(3.3)}</p>,
    AuthPage: NoPage,
    ConfirmationPage: NoPage,
    TooLatePage: NoPage,
    NotFoundPage: NoPage,
    DesignPage: NoPage,
  };
});

describe("App", () => {
  test("a price already on screen is rewritten when the language changes", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText("€3.30")).toBeInTheDocument();

    act(() => chooseLanguage("fr"));

    expect(screen.getByText("3,30 €")).toBeInTheDocument();
  });
});
