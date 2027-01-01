import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StartPage } from "./StartPage";
import { getUser } from "../api/auth";
import { createSession, joinSession } from "../api/sessions";
import { useFriterie } from "../hooks/useFriterie";
import { getFriteriesNear } from "../api/friteries";
import { getBrowserPosition } from "../utils/browserPosition";
import type { Mock } from "vitest";
import { i18n } from "../i18n";
import { renderIn } from "../testLanguage";

vi.mock("../api/auth");
vi.mock("../api/sessions");
vi.mock("../hooks/useFriterie");
vi.mock("../api/friteries");
vi.mock("../utils/browserPosition");

const mockNavigate = vi.fn();

const USUAL_FRITERIE_ID = "b5ce1d14-b4b4-493c-846b-eaab8a464240";

vi.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  })
);

// Wednesday 6 January 2027 at 11:30.
const closedUntilWednesday = { isOrderableToday: false, reopensAt: new Date(2027, 0, 6, 11, 30) };

const closedWithUnknownReopening = { isOrderableToday: false, reopensAt: null };

const fillInNewSession = ({ iban, beneficiaryName }: { iban: string; beneficiaryName: string }) => {
  fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: iban } });
  fireEvent.change(screen.getByLabelText("Beneficiary name"), { target: { value: beneficiaryName } });
};

const noAnswer = () => new Promise(() => {});

const createBlock = () => within(screen.getByRole("region", { name: "Create a session" }));

const joinBlock = () => within(screen.getByRole("region", { name: "Join a session" }));

const typeSessionCode = (code: string) => {
  fireEvent.change(screen.getByLabelText("Session code"), { target: { value: code } });
};

const usual = {
  id: USUAL_FRITERIE_ID,
  name: "Friterie de la gare",
  city: "Mont-Saint-Guibert",
  distanceKm: 3,
  isOrderableToday: true,
};

const moustache = { id: "moustache-id", name: "Chez Moustache", city: "Ottignies", distanceKm: 0.44, isOrderableToday: true };

const passion = { id: "passion-id", name: "Passion Frites", city: "Walhain", distanceKm: 7.06, isOrderableToday: false };

const openFriteriePicker = () => fireEvent.click(screen.getByRole("button", { name: "Choose another friterie" }));

describe("StartPage", () => {
  beforeEach(() => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });
  });

  afterEach(() => {
    localStorage.clear();
  });

  test("the owner can create a session the company pays for", async () => {
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);

    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });
    fireEvent.change(screen.getByLabelText("Beneficiary name"), { target: { value: "Ada Lovelace" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "The company pays" }));
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith({
        iban: "BE68539007547034",
        beneficiaryName: "Ada Lovelace",
        isPaidByCompany: true,
        friterieId: USUAL_FRITERIE_ID,
      })
    );
  });

  test("a new session uses the usual friterie, named in the create block, with no request for the position", async () => {
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    expect(createBlock().getByText("Friterie: Friterie de la gare")).toBeInTheDocument();
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: USUAL_FRITERIE_ID }))
    );
    expect(getBrowserPosition).not.toHaveBeenCalled();
  });

  test("the owner sees the friteries near their position, each with its distance and whether it is open", async () => {
    (getBrowserPosition as Mock).mockResolvedValue({ latitude: 50.67, longitude: 4.61 });
    (getFriteriesNear as Mock).mockResolvedValue([moustache, usual, passion]);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    const picker = within(screen.getByRole("dialog", { name: "Choose a friterie" }));
    const lines = (await picker.findAllByRole("listitem")).map((line) => line.textContent);
    expect(lines).toEqual([
      "Chez MoustacheOttignies · 0.4 kmOpen today",
      "Friterie de la gareMont-Saint-Guibert · 3.0 kmOpen todayChosen",
      "Passion FritesWalhain · 7.1 kmClosed today",
    ]);
    expect(picker.getByRole("button", { name: /Friterie de la gare/ })).toHaveAttribute("aria-pressed", "true");
    expect(getFriteriesNear).toHaveBeenCalledWith({ latitude: 50.67, longitude: 4.61 });
    expect(picker.queryByText(/position is not available/)).not.toBeInTheDocument();
  });

  test("the friterie picked is named in the create block, is the one checked for opening, and goes in the session", async () => {
    (getBrowserPosition as Mock).mockResolvedValue({ latitude: 50.67, longitude: 4.61 });
    (getFriteriesNear as Mock).mockResolvedValue([moustache, usual]);
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    openFriteriePicker();

    fireEvent.click(await screen.findByRole("button", { name: /Chez Moustache/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(createBlock().getByText("Friterie: Chez Moustache")).toBeInTheDocument();
    expect(useFriterie).toHaveBeenLastCalledWith("moustache-id");
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: "moustache-id" }))
    );
  });

  test("when the browser gives no position, the list is the one around the usual friterie, and says so", async () => {
    (getBrowserPosition as Mock).mockResolvedValue(null);
    (getFriteriesNear as Mock).mockResolvedValue([usual, moustache]);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    expect(await screen.findByRole("button", { name: /Chez Moustache/ })).toBeInTheDocument();
    expect(getFriteriesNear).toHaveBeenCalledWith({ latitude: 50.6375544, longitude: 4.6134811 });
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Your position is not available. Here are the friteries around Friterie de la gare, with their distance from it."
    );
  });

  test("the jumping fries show while the friteries are looked for", () => {
    (getBrowserPosition as Mock).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    expect(within(screen.getByRole("dialog")).getAllByTestId("fry")).toHaveLength(3);
  });

  test("when Fritzy does not list the friteries, the picker says so and a session can still be created", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    (getBrowserPosition as Mock).mockResolvedValue(null);
    (getFriteriesNear as Mock).mockRejectedValue(new Error("HTTP error: 503"));
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    openFriteriePicker();

    expect(await screen.findByRole("alert")).toHaveTextContent("Fritzy does not give the list of friteries. Try again later.");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: USUAL_FRITERIE_ID }))
    );
  });

  test("the beneficiary name is filled in again for the next session", async () => {
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    const { unmount } = render(<StartPage userId="owner" />);
    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });
    fireEvent.change(screen.getByLabelText("Beneficiary name"), { target: { value: "Ada Lovelace" } });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));
    await waitFor(() => expect(createSession).toHaveBeenCalled());
    unmount();

    render(<StartPage userId="owner" />);

    expect(screen.getByLabelText("Beneficiary name")).toHaveValue("Ada Lovelace");
  });

  test("a wrong IBAN shows its error under the field and no session can be created", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547035", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("The IBAN is invalid (wrong checksum)");
    expect(screen.getByRole("button", { name: "Create the session" })).toBeDisabled();
  });

  test("an IBAN from outside Belgium and France shows its error under the field", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "NL91ABNA0417164300", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("Only Belgian (BE) and French (FR) IBANs are accepted");
  });

  test("a Belgian IBAN of the wrong length shows its error under the field", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE6853900754703", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("A Belgian IBAN must have 16 characters");
  });

  test("a French IBAN of the wrong length shows its error under the field", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "FR142004101005", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("A French IBAN must have 27 characters");
  });

  test("an IBAN with a character other than a letter or a digit shows its error under the field", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68-39007547034", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("The IBAN contains invalid characters");
  });

  test("an IBAN error already shown is rewritten when the language changes", () => {
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547035", beneficiaryName: "Ada Lovelace" });

    act(() => {
      i18n.changeLanguage("fr");
    });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("L'IBAN est invalide (somme de contrôle incorrecte)");
  });

  test("a session cannot be created without a beneficiary name", () => {
    render(<StartPage userId="owner" />);

    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });

    expect(screen.getByRole("button", { name: "Create the session" })).toBeDisabled();
  });

  test("the welcome mascot greets beside the title, with no closed banner, when the friterie is open", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: { isOrderableToday: true }, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome to OnlyFries!");
    expect(screen.getByRole("img", { name: "Bintje is waving" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Bintje is sleeping" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("while the friterie status loads, no mascot shows yet", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: true });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome to OnlyFries!");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  test("when Fritzy gives no status, the welcome mascot greets and no closed banner shows", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "Bintje is waving" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("when the friterie is closed, the asleep mascot takes the welcome one's place and a banner says when it reopens", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "Bintje is sleeping" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Bintje is waving" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("CLOSED");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The friterie is closed. It reopens on Wednesday, 6 January at 11:30."
    );
  });

  test("when the friterie is closed, asking for a session opens a confirmation and creates nothing yet", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    const dialog = screen.getByRole("dialog", { name: "The friterie is closed" });
    expect(within(dialog).getByText("It reopens on Wednesday, 6 January at 11:30. Create the session anyway?")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Create the session" })).toBeInTheDocument();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("the confirmation only asks the question when the reopening date is unknown", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedWithUnknownReopening, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    const dialog = screen.getByRole("dialog", { name: "The friterie is closed" });
    expect(within(dialog).getByText("Create the session anyway?")).toBeInTheDocument();
  });

  test("Cancel closes the confirmation and creates nothing", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("Escape closes the confirmation and creates nothing", () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("confirming in the window creates the session", async () => {
    (useFriterie as Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Create the session" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith({
        iban: "BE68539007547034",
        beneficiaryName: "Ada Lovelace",
        isPaidByCompany: false,
        friterieId: USUAL_FRITERIE_ID,
      })
    );
  });

  test("a failed creation shows a banner in the create block, not a browser dialog", async () => {
    const browserAlert = vi.spyOn(window, "alert").mockImplementation(() => {});
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockRejectedValue(new Error("Error creating session"));
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    const banner = await createBlock().findByRole("alert");
    expect(banner).toHaveTextContent("The session could not be created. Try again.");
    expect(joinBlock().queryByRole("alert")).not.toBeInTheDocument();
    expect(browserAlert).not.toHaveBeenCalled();
  });

  test("an answer with no session code counts as a failed creation", async () => {
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockResolvedValue({ data: {} });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    expect(await createBlock().findByRole("alert")).toHaveTextContent("The session could not be created. Try again.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the creation banner leaves at the next try", async () => {
    (getUser as Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as Mock).mockRejectedValueOnce(new Error("Error creating session")).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));
    await createBlock().findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Create the session" }));

    expect(createBlock().queryByRole("alert")).not.toBeInTheDocument();
  });

  test("before creating a session, the person can open the help for a first order on Fritzy", () => {
    render(<StartPage userId="owner" />);
    const createButton = createBlock().getByRole("button", { name: "Create the session" });
    const helpLink = createBlock().getByRole("button", { name: "How do I place the order on Fritzy?" });

    fireEvent.click(helpLink);

    expect(createButton.compareDocumentPosition(helpLink)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const help = within(screen.getByRole("dialog", { name: "First order on Fritzy" }));
    expect(help.getAllByRole("listitem")).toHaveLength(3);
    expect(help.getByRole("link", { name: "Install the Fritzy script" })).toBeInTheDocument();
  });

  test("the help names the buttons of an English browser and links the English add-on page", () => {
    render(<StartPage userId="owner" />);

    fireEvent.click(screen.getByRole("button", { name: "How do I place the order on Fritzy?" }));

    const help = within(screen.getByRole("dialog"));
    const [installTampermonkeyStep, allowScriptsStep, installScriptStep] = help.getAllByRole("listitem");
    expect(installTampermonkeyStep).toHaveTextContent("click “Add to Chrome” or “Add to Firefox”");
    expect(allowScriptsStep).toHaveTextContent("choose “Manage extension”, then turn on “Allow User Scripts”.");
    expect(installScriptStep).toHaveTextContent("click “Install” in the tab that opens.");
    expect(help.getByRole("link", { name: "Tampermonkey for Firefox" })).toHaveAttribute(
      "href",
      "https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/"
    );
  });

  test("in French, the help names the buttons of a French browser and links the French add-on page", () => {
    renderIn("fr", <StartPage userId="owner" />);

    fireEvent.click(screen.getByRole("button", { name: "Comment passer la commande sur Fritzy\u00a0?" }));

    const help = within(screen.getByRole("dialog"));
    const [installTampermonkeyStep] = help.getAllByRole("listitem");
    expect(installTampermonkeyStep).toHaveTextContent("cliquez sur « Ajouter à Google Chrome » ou « Ajouter à Firefox »");
    expect(help.getByRole("link", { name: "Tampermonkey pour Firefox" })).toHaveAttribute(
      "href",
      "https://addons.mozilla.org/fr/firefox/addon/tampermonkey/"
    );
  });

  test("in French, the IBAN field hints at a Belgian or a French IBAN", () => {
    renderIn("fr", <StartPage userId="owner" />);

    expect(screen.getByRole("textbox", { name: "IBAN" })).toHaveAttribute("placeholder", "IBAN belge (BE) ou français (FR)");
  });

  test("a person can join a session with its code", async () => {
    (joinSession as Mock).mockResolvedValue({ data: {} });
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE7");
    fireEvent.click(screen.getByRole("button", { name: "Join the session" }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(joinSession).toHaveBeenCalledWith("FRITE7");
  });

  test("a session cannot be joined while the code field is empty", () => {
    render(<StartPage userId="owner" />);

    expect(screen.getByRole("button", { name: "Join the session" })).toBeDisabled();
  });

  test("a failed join shows a banner in the join block, not a browser dialog", async () => {
    const browserAlert = vi.spyOn(window, "alert").mockImplementation(() => {});
    (joinSession as Mock).mockRejectedValue(new Error("Error joining session"));
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Join the session" }));

    const banner = await joinBlock().findByRole("alert");
    expect(banner).toHaveTextContent(
      "This session cannot be joined. Check the code, then try again."
    );
    expect(createBlock().queryByRole("alert")).not.toBeInTheDocument();
    expect(browserAlert).not.toHaveBeenCalled();
  });

  test("an answer with no data counts as a failed join", async () => {
    (joinSession as Mock).mockResolvedValue({ data: null });
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Join the session" }));

    expect(await joinBlock().findByRole("alert")).toHaveTextContent("This session cannot be joined.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the join banner leaves at the next try", async () => {
    (joinSession as Mock).mockRejectedValueOnce(new Error("Error joining session")).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);
    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Join the session" }));
    await joinBlock().findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Join the session" }));

    expect(joinBlock().queryByRole("alert")).not.toBeInTheDocument();
  });
});
