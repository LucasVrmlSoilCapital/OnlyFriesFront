import { fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "../../contexts/AuthContext";
import { supabase } from "../../api/supabase";
import { AppTopBar } from "../layout";

jest.mock("../../api/supabase", () => ({
  supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn(), updateUser: jest.fn() } },
}));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useLocation: () => ({ pathname: "/" }),
    useNavigate: () => jest.fn(),
  }),
  { virtual: true }
);

const auth = supabase.auth as unknown as Record<"getSession" | "onAuthStateChange" | "updateUser", jest.Mock>;

const signIn = (metadata: { full_name?: string }) => {
  const user = { email: "camille@example.com", user_metadata: metadata };
  auth.getSession.mockResolvedValue({ data: { session: { user } } });
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: () => {} } } });
};

const renderTopBar = () =>
  render(
    <AuthProvider>
      <AppTopBar />
    </AuthProvider>
  );

const openProfile = async (initialsName: string) => {
  fireEvent.click(await screen.findByRole("button", { name: initialsName }));
  fireEvent.click(screen.getByRole("button", { name: "Mon profil" }));
};

const nicknameField = () => screen.getByRole("textbox", { name: "Pseudo" });

describe("the profile window", () => {
  test("Mon profil in the account block opens the window, with the current nickname in its field", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();

    await openProfile("Camille");

    expect(screen.getByRole("dialog", { name: "Mon profil" })).toBeInTheDocument();
    expect(nicknameField()).toHaveValue("Camille");
    expect(nicknameField()).toHaveFocus();
    expect(screen.queryByRole("group", { name: "Mon compte" })).not.toBeInTheDocument();
  });

  test("for a person with no nickname, the field is empty", async () => {
    signIn({});
    renderTopBar();

    await openProfile("camille@example.com");

    expect(nicknameField()).toHaveValue("");
  });

  test("Annuler closes the window, writes nothing and puts the focus back on the initials", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Camille" })).toHaveFocus();
  });
});
