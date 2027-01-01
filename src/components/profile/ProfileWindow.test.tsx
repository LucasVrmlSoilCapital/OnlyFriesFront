import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider } from "../../contexts/AuthContext";
import { supabase } from "../../api/supabase";
import { NICKNAME_MAX_LENGTH } from "../../config/nickname";
import { NICKNAME_MAX_LENGTH as backendNicknameMaxLength } from "../../../supabase/functions/_shared/accountName";
import { drawnLayersOf } from "../design/testPictureLayers";
import { AppTopBar } from "../layout";
import type { Mock } from "vitest";

vi.mock("../../api/supabase", () => ({
  supabase: { auth: { getSession: vi.fn(), onAuthStateChange: vi.fn(), updateUser: vi.fn() } },
}));

vi.mock(
  "react-router-dom",
  () => ({
    useLocation: () => ({ pathname: "/" }),
    useNavigate: () => vi.fn(),
  })
);

const auth = supabase.auth as unknown as Record<"getSession" | "onAuthStateChange" | "updateUser", Mock>;

// Like Supabase: after a successful write, it announces the updated account.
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
  fireEvent.click(screen.getByRole("button", { name: "My profile" }));
};

const nicknameField = () => screen.getByRole("textbox", { name: "Nickname" });

const largePicture = () => screen.getByRole("img", { name: "Your picture" });

const choice = (groupName: string, choiceName: string) =>
  within(screen.getByRole("group", { name: groupName })).getByRole("radio", { name: choiceName });

const choiceNamesOf = (groupName: string) => {
  const radios = within(screen.getByRole("group", { name: groupName })).getAllByRole("radio");
  return radios.map((radio) => radio.getAttribute("aria-label"));
};

const radioNameAttributesOf = (groupName: string) => {
  const radios = within(screen.getByRole("group", { name: groupName })).getAllByRole("radio");
  return Array.from(new Set(radios.map((radio) => radio.getAttribute("name"))));
};

const typeAndSaveNickname = (nickname: string) => {
  fireEvent.change(nicknameField(), { target: { value: nickname } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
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
  test("My profile in the account block opens the window, with the current nickname in its field", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();

    await openProfile("Camille");

    expect(screen.getByRole("dialog", { name: "My profile" })).toBeInTheDocument();
    expect(nicknameField()).toHaveValue("Camille");
    expect(nicknameField()).toHaveFocus();
    expect(screen.queryByRole("group", { name: "My account" })).not.toBeInTheDocument();
  });

  test("the window holds the switch of the app's language", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();

    await openProfile("Camille");

    expect(within(screen.getByRole("dialog")).getByRole("group", { name: "Language" })).toBeInTheDocument();
  });

  test("for a person with no nickname, the field is empty", async () => {
    signIn({});
    renderTopBar();

    await openProfile("camille@example.com");

    expect(nicknameField()).toHaveValue("");
  });

  test("Cancel closes the window, writes nothing and puts the focus back on the account button", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Camille" })).toHaveFocus();
  });

  test("Save writes the nickname trimmed, closes the window and the bar shows it at once", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("  Cam la Frite  ");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Cam la Frite", picture_accessories: [] } });
    expect(screen.getByRole("button", { name: "Cam la Frite" })).toBeInTheDocument();
  });

  test("Enter in the field saves the nickname", async () => {
    signIn({});
    renderTopBar();
    await openProfile("camille@example.com");

    userEvent.type(nicknameField(), "Cam{enter}");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Cam", picture_accessories: [] } });
  });

  test("saving an empty field removes the nickname, and the account button is named after the email again", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("   ");

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: null, picture_accessories: [] } });
    expect(screen.getByRole("button", { name: "camille@example.com" })).toBeInTheDocument();
  });

  test("a failed save says so and keeps the window open, with the nickname typed", async () => {
    signIn({ full_name: "Camille" });
    auth.updateUser.mockResolvedValue({ data: { user: null }, error: { message: "refused" } });
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("Cam");

    expect(await screen.findByRole("alert")).toHaveTextContent("Your profile could not be saved. Try again.");
    expect(screen.getByRole("dialog", { name: "My profile" })).toBeInTheDocument();
    expect(nicknameField()).toHaveValue("Cam");
    expect(screen.getByRole("button", { name: "Camille" })).toBeInTheDocument();
  });

  test("while the profile is being saved, Save takes no second click", async () => {
    signIn({ full_name: "Camille" });
    auth.updateUser.mockReturnValue(new Promise(() => {}));
    renderTopBar();
    await openProfile("Camille");

    typeAndSaveNickname("Cam");

    expect(screen.getByRole("button", { name: /Save/ })).toBeDisabled();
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

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "Augusta Ada King, Counte", picture_accessories: [] } });
  });

  test("saving a nickname of 24 characters that ends with an emoji keeps the whole emoji", async () => {
    signIn({ full_name: "abcdefghijklmnopqrstuvw🍟" });
    renderTopBar();
    await openProfile("abcdefghijklmnopqrstuvw🍟");

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { full_name: "abcdefghijklmnopqrstuvw🍟", picture_accessories: [] } });
  });

  test("the front and the backend allow the same length of nickname", () => {
    expect(NICKNAME_MAX_LENGTH).toBe(backendNicknameMaxLength);
  });
});

describe("saving the picture", () => {
  test("Save writes the nickname and the accessories in one save, and the bar shows the picture at once", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["sunglasses"] });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(choice("Headwear", "Fry cook cap"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitForWindowToClose();
    expect(auth.updateUser).toHaveBeenCalledTimes(1);
    expect(auth.updateUser).toHaveBeenCalledWith({
      data: { full_name: "Camille", picture_accessories: ["paper-hat", "sunglasses"] },
    });
    const accountButton = screen.getByRole("button", { name: "Camille" });
    expect(drawnLayersOf(accountButton)).toEqual(["layer-head", "layer-sunglasses", "layer-paper-hat"]);
  });

  test("closing without saving writes nothing, and the picture stays the saved one", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["sunglasses"] });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(choice("Headwear", "Fry cook cap"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(auth.updateUser).not.toHaveBeenCalled();
    const accountButton = screen.getByRole("button", { name: "Camille" });
    expect(drawnLayersOf(accountButton)).toEqual(["layer-head", "layer-sunglasses"]);

    await openProfile("Camille");

    expect(choice("Headwear", "None")).toBeChecked();
  });
});

describe("the picture in the profile window", () => {
  test("the window shows the picture of the account, with its accessories picked", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["crown", "red-background"] });
    renderTopBar();

    await openProfile("Camille");

    expect(drawnLayersOf(largePicture())).toEqual(["layer-red-background", "layer-head", "layer-crown"]);
    expect(choice("Headwear", "Crown of the fry king")).toBeChecked();
    expect(choice("Glasses", "None")).toBeChecked();
    expect(choice("Face", "Nothing")).toBeChecked();
    expect(choice("Background", "Ketchup red")).toBeChecked();
  });

  test("picking a choice changes the large picture at once", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["crown"] });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(choice("Headwear", "Fry cook cap"));
    fireEvent.click(choice("Face", "Handlebar moustache"));

    expect(drawnLayersOf(largePicture())).toEqual(["layer-head", "layer-moustache", "layer-paper-hat"]);
  });

  test("picking the none choice of a group takes its accessory off", async () => {
    signIn({ full_name: "Camille", picture_accessories: ["crown", "sunglasses"] });
    renderTopBar();
    await openProfile("Camille");

    fireEvent.click(choice("Headwear", "None"));

    expect(drawnLayersOf(largePicture())).toEqual(["layer-head", "layer-sunglasses"]);
  });

  test("each choice of a group is a radio button with its name, so a screen reader hears it", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();

    await openProfile("Camille");

    expect(choiceNamesOf("Headwear")).toEqual(["None", "Fry cook cap", "Crown of the fry king", "Little Belgian flag", "Ketchup squirt"]);
    expect(choiceNamesOf("Glasses")).toEqual(["None", "Onion rings", "Dark glasses", "Ketchup hearts", "Frying oil diving mask"]);
    expect(choiceNamesOf("Face")).toEqual(["Nothing", "Handlebar moustache", "Fry cook beard", "Fry in the mouth", "Chewing gum bubble"]);
    expect(choiceNamesOf("Background")).toEqual(["Cream", "Fry yellow", "Ketchup red", "Pickle green", "Stall awning"]);
  });

  test("the radio buttons of a group form one keyboard group, apart from the other groups", async () => {
    signIn({ full_name: "Camille" });
    renderTopBar();

    await openProfile("Camille");

    // The browser moves between radio buttons with the arrow keys when they have the same name attribute.
    const radioNameAttributesPerAccessoryGroup = ["Headwear", "Glasses", "Face", "Background"].map(radioNameAttributesOf);
    const nameAttributeCounts = radioNameAttributesPerAccessoryGroup.map((nameAttributes) => nameAttributes.length);
    const distinctNameAttributes = new Set(radioNameAttributesPerAccessoryGroup.flat());
    expect(nameAttributeCounts).toEqual([1, 1, 1, 1]);
    expect(distinctNameAttributes.size).toBe(4);
  });
});
