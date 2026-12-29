import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StartPage } from "./StartPage";
import { getUser } from "../api/auth";
import { createSession, joinSession } from "../api/sessions";
import { useFriterieStatus } from "../hooks/useFriterieStatus";

jest.mock("../api/auth");
jest.mock("../api/sessions");
jest.mock("../hooks/useFriterieStatus");

const mockNavigate = jest.fn();

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

// Le mercredi 6 janvier 2027 à 11h30.
const closedUntilWednesday = { isOrderableToday: false, reopensAt: new Date(2027, 0, 6, 11, 30) };

const closedWithUnknownReopening = { isOrderableToday: false, reopensAt: null };

const fillInNewSession = ({ iban, beneficiaryName }: { iban: string; beneficiaryName: string }) => {
  fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: iban } });
  fireEvent.change(screen.getByLabelText("Nom du bénéficiaire"), { target: { value: beneficiaryName } });
};

const noAnswer = () => new Promise(() => {});

const createBlock = () => within(screen.getByRole("region", { name: "Créer une session" }));

const joinBlock = () => within(screen.getByRole("region", { name: "Rejoindre une session" }));

const typeSessionCode = (code: string) => {
  fireEvent.change(screen.getByLabelText("Code de session"), { target: { value: code } });
};

describe("StartPage", () => {
  beforeEach(() => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });
  });

  afterEach(() => {
    localStorage.clear();
  });

  test("the owner can create a session the company pays for", async () => {
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);

    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });
    fireEvent.change(screen.getByLabelText("Nom du bénéficiaire"), { target: { value: "Ada Lovelace" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "C'est la maison qui offre" }));
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith({
        iban: "BE68539007547034",
        beneficiaryName: "Ada Lovelace",
        isPaidByCompany: true,
      })
    );
  });

  test("the beneficiary name is filled in again for the next session", async () => {
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    const { unmount } = render(<StartPage userId="owner" />);
    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });
    fireEvent.change(screen.getByLabelText("Nom du bénéficiaire"), { target: { value: "Ada Lovelace" } });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));
    await waitFor(() => expect(createSession).toHaveBeenCalled());
    unmount();

    render(<StartPage userId="owner" />);

    expect(screen.getByLabelText("Nom du bénéficiaire")).toHaveValue("Ada Lovelace");
  });

  test("a wrong IBAN shows its error under the field and no session can be created", () => {
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547035", beneficiaryName: "Ada Lovelace" });

    expect(screen.getByLabelText("IBAN")).toHaveAccessibleDescription("L'IBAN est invalide (somme de contrôle incorrecte)");
    expect(screen.getByRole("button", { name: "Créer la session" })).toBeDisabled();
  });

  test("a session cannot be created without a beneficiary name", () => {
    render(<StartPage userId="owner" />);

    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });

    expect(screen.getByRole("button", { name: "Créer la session" })).toBeDisabled();
  });

  test("the welcome mascot greets beside the title, with no closed banner, when the friterie is open", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: { isOrderableToday: true }, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenue sur OnlyFries !");
    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte dort" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("while the friterie status loads, no mascot shows yet", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: true });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenue sur OnlyFries !");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  test("when Fritzy gives no status, the welcome mascot greets and no closed banner shows", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("when the friterie is closed, the asleep mascot takes the welcome one's place and a banner says when it reopens", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "La mascotte dort" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte salue de la main" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("FERMÉ");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La friterie est fermée. Elle rouvre mercredi 6 janvier à 11h30."
    );
  });

  test("when the friterie is closed, asking for a session opens a confirmation and creates nothing yet", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    const dialog = screen.getByRole("dialog", { name: "La friterie est fermée" });
    expect(within(dialog).getByText("Elle rouvre mercredi 6 janvier à 11h30. Créer la session quand même ?")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Créer la session" })).toBeInTheDocument();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("the confirmation only asks the question when the reopening date is unknown", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedWithUnknownReopening, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    const dialog = screen.getByRole("dialog", { name: "La friterie est fermée" });
    expect(within(dialog).getByText("Créer la session quand même ?")).toBeInTheDocument();
  });

  test("Annuler closes the confirmation and creates nothing", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("Escape closes the confirmation and creates nothing", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("confirming in the window creates the session", async () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Créer la session" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith({
        iban: "BE68539007547034",
        beneficiaryName: "Ada Lovelace",
        isPaidByCompany: false,
      })
    );
  });

  test("a failed creation shows a banner in the create block, not a browser dialog", async () => {
    const browserAlert = jest.spyOn(window, "alert").mockImplementation(() => {});
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockRejectedValue(new Error("Error creating session"));
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    const banner = await createBlock().findByRole("alert");
    expect(banner).toHaveTextContent("La session n'a pas pu être créée. Réessayez.");
    expect(joinBlock().queryByRole("alert")).not.toBeInTheDocument();
    expect(browserAlert).not.toHaveBeenCalled();
  });

  test("an answer with no session code counts as a failed creation", async () => {
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: {} });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(await createBlock().findByRole("alert")).toHaveTextContent("La session n'a pas pu être créée. Réessayez.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the creation banner leaves at the next try", async () => {
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockRejectedValueOnce(new Error("Error creating session")).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));
    await createBlock().findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(createBlock().queryByRole("alert")).not.toBeInTheDocument();
  });

  test("before creating a session, the person can open the help for a first order on Fritzy", () => {
    render(<StartPage userId="owner" />);
    const createButton = createBlock().getByRole("button", { name: "Créer la session" });
    const helpLink = createBlock().getByRole("button", { name: "Comment passer la commande sur Fritzy ?" });

    fireEvent.click(helpLink);

    expect(createButton.compareDocumentPosition(helpLink)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const help = within(screen.getByRole("dialog", { name: "Première commande sur Fritzy" }));
    expect(help.getAllByRole("listitem")).toHaveLength(3);
    expect(help.getByRole("link", { name: "Installer le script Fritzy" })).toBeInTheDocument();
  });

  test("a person can join a session with its code", async () => {
    (joinSession as jest.Mock).mockResolvedValue({ data: {} });
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE7");
    fireEvent.click(screen.getByRole("button", { name: "Rejoindre la session" }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/session/FRITE7"));
    expect(joinSession).toHaveBeenCalledWith("FRITE7");
  });

  test("a session cannot be joined while the code field is empty", () => {
    render(<StartPage userId="owner" />);

    expect(screen.getByRole("button", { name: "Rejoindre la session" })).toBeDisabled();
  });

  test("a failed join shows a banner in the join block, not a browser dialog", async () => {
    const browserAlert = jest.spyOn(window, "alert").mockImplementation(() => {});
    (joinSession as jest.Mock).mockRejectedValue(new Error("Error joining session"));
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Rejoindre la session" }));

    const banner = await joinBlock().findByRole("alert");
    expect(banner).toHaveTextContent(
      "Impossible de rejoindre cette session. Vérifiez le code, puis réessayez."
    );
    expect(createBlock().queryByRole("alert")).not.toBeInTheDocument();
    expect(browserAlert).not.toHaveBeenCalled();
  });

  test("an answer with no data counts as a failed join", async () => {
    (joinSession as jest.Mock).mockResolvedValue({ data: null });
    render(<StartPage userId="owner" />);

    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Rejoindre la session" }));

    expect(await joinBlock().findByRole("alert")).toHaveTextContent("Impossible de rejoindre cette session.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("the join banner leaves at the next try", async () => {
    (joinSession as jest.Mock).mockRejectedValueOnce(new Error("Error joining session")).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);
    typeSessionCode("FRITE0");
    fireEvent.click(screen.getByRole("button", { name: "Rejoindre la session" }));
    await joinBlock().findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: "Rejoindre la session" }));

    expect(joinBlock().queryByRole("alert")).not.toBeInTheDocument();
  });
});
