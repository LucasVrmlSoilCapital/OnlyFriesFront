import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider } from "../../contexts/AuthContext";
import { supabase } from "../../api/supabase";
import { NICKNAME_MAX_LENGTH } from "../../config/nickname";
import { NICKNAME_MAX_LENGTH as backendNicknameMaxLength } from "../../../supabase/functions/_shared/accountName";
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

// Comme Supabase : après une écriture réussie, il annonce le compte mis à jour.
const signIn = (metadata: { full_name?: string; picture_accessories?: unknown }) => {
  const user = { email: "camille@example.com", user_metadata: metadata };
  let announceAccount: (event: string, session: unknown) => void = () => {};
  auth.getSession.mockResolvedValue({ data: { session: { user } } });
  auth.onAuthStateChange.mockImplementation((listener) => {
    announceAccount = listener;
    return { data: { subscription: { unsubscribe: () => {} } } };
  });
  auth.updateUser.mockImplementation(async ({ data }) => {
    const updatedUser = { ...user, user_metadata: { ...metadata, ...data } };
    announceAccount("USER_UPDATED", { user: updatedUser });
    return { data: { user: updatedUser }, error: null };
  });
};

const renderTopBar = () =>
  render(
    <AuthProvider>
      <AppTopBar />
    </AuthProvider>
  );

const openProfile = async (accountButtonName: string) => {
  fireEvent.click(await screen.findByRole("button", { name: accountButtonName }));
  fireEvent.click(screen.getByRole("button", { name: "Mon profil" }));
};

const drawnLayersOf = (element: HTMLElement) =>
  within(element)
    .getAllByTestId(/^layer-/)
    .map((layer) => layer.dataset.testid);

const nicknameField = () => screen.getByRole("textbox", { name: "Pseudo" });

const typeAndSaveNickname = (nickname: string) => {
  fireEvent.change(nicknameField(), { target: { value: nickname } });
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
};

const waitForWindowToClose = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

describe("the picture in the top bar", () => {
  test("the account button shows the picture saved in the account", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["crown", "sunglasses"] });

    renderTopBar();

    const accountButton = await screen.findByRole("button", { name: "Camille" });
    expect(drawnLayersOf(accountButton)).toEqual(["layer-head", "layer-sunglasses", "layer-crown"]);
    expect(accountButton).toHaveTextContent(/^$/);
  });

  test("an id the app does not know is ignored", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["top-hat", "crown"] });

    renderTopBar();

    const accountButton = await screen.findByRole("button", { name: "Camille" });
    expect(drawnLayersOf(accountButton)).toEqual(["layer-head", "layer-crown"]);
  });

  test("saved accessories that are not a list give the plain head", async () => {
    signIn({ full_name: "Camille", picture_accessories: 12 });

    renderTopBar();

    const accountButton = await screen.findByRole("button", { name: "Camille" });
    expect(drawnLayersOf(accountButton)).toEqual(["layer-head"]);
  });
});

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

  test("Annuler closes the window, writes nothing and puts the focus back on the account button", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Camille" })).toHaveFocus();
  });

  test("Enregistrer writes the nickname trimmed, closes the window and the bar shows it at once", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("  Cam la Frite  ");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Cam la Frite" } });
    expect(screen.getByRole("button", { name: "Cam la Frite" })).toBeInTheDocument();
  });

  test("Enter in the field saves the nickname", async () => {
    signIn({});
    renderTopBar();
    await openProfile("camille@example.com");

    userEvent.type(nicknameField(), "Cam{enter}");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Cam" } });
  });

  test("saving an empty field removes the nickname, and the account button is named after the email again", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("   ");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: null } });
    expect(screen.getByRole("button", { name: "camille@example.com" })).toBeInTheDocument();
  });

  test("a failed save says so and keeps the window open, with the nickname typed", async () => {
    signIn({ full_name: "Camille" });
    auth.updateUser.mockResolvedValue({ data: { user: null }, error: { message: "refused" } });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("Cam");

    expect(await screen.findByRole("alert")).toHaveTextContent("Le pseudo n'a pas pu être enregistré. Réessayez.");
    expect(screen.getByRole("dialog", { name: "Mon profil" })).toBeInTheDocument();
    expect(nicknameField()).toHaveValue("Cam");
    expect(screen.getByRole("button", { name: "Camille" })).toBeInTheDocument();
  });

  test("while the nickname is being saved, Enregistrer takes no second click", async () => {
    signIn({ full_name: "Camille" });
    auth.updateUser.mockReturnValue(new Promise(() => {}));
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("Cam");

    expect(screen.getByRole("button", { name: /Enregistrer/ })).toBeDisabled();
  });

  test("the field takes 24 characters at most", async () => {
    signIn({});
    renderTopBar();
    await openProfile("camille@example.com");

    userEvent.type(nicknameField(), "abcdefghijklmnopqrstuvwxyz");

    expect(nicknameField()).toHaveValue("abcdefghijklmnopqrstuvwx");
  });

  test("a longer nickname already in the account is saved cut at 24 characters", async () => {
    signIn({ full_name: "Augusta Ada King, Countess of Lovelace" });
    renderTopBar();
    await openProfile("Augusta Ada King, Countess of Lovelace");

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Augusta Ada King, Counte" } });
  });

  test("saving a nickname of 24 characters that ends with an emoji keeps the whole emoji", async () => {
    signIn({ full_name: "abcdefghijklmnopqrstuvw🍟" });
    renderTopBar();
    await openProfile("abcdefghijklmnopqrstuvw🍟");

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "abcdefghijklmnopqrstuvw🍟" } });
  });

  test("the front and the backend allow the same length of nickname", () => {
    expect(NICKNAME_MAX_LENGTH).toBe(backendNicknameMaxLength);
  });
});
