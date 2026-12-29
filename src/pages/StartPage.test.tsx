import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StartPage } from "./StartPage";
import { getUser } from "../api/auth";
import { createSession, joinSession } from "../api/sessions";
import { useFriterie } from "../hooks/useFriterie";
import { getFriteriesNear } from "../api/friteries";
import { getBrowserPosition } from "../utils/browserPosition";

jest.mock("../api/auth");
jest.mock("../api/sessions");
jest.mock("../hooks/useFriterie");
jest.mock("../api/friteries");
jest.mock("../utils/browserPosition");

const mockNavigate = jest.fn();

const USUAL_FRITERIE_ID = "b5ce1d14-b4b4-493c-846b-eaab8a464240";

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

const usual = {
  id: USUAL_FRITERIE_ID,
  name: "Friterie de la gare",
  city: "Mont-Saint-Guibert",
  distanceKm: 3,
  isOrderableToday: true,
};

const moustache = { id: "moustache-id", name: "Chez Moustache", city: "Ottignies", distanceKm: 0.44, isOrderableToday: true };

const passion = { id: "passion-id", name: "Passion Frites", city: "Walhain", distanceKm: 7.06, isOrderableToday: false };

const openFriteriePicker = () => fireEvent.click(screen.getByRole("button", { name: "Choisir une autre friterie" }));

describe("StartPage", () => {
  beforeEach(() => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });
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
        friterieId: USUAL_FRITERIE_ID,
      })
    );
  });

  test("a new session uses the usual friterie, named in the create block, with no request for the position", async () => {
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(createBlock().getByText("Friterie : Friterie de la gare")).toBeInTheDocument();
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: USUAL_FRITERIE_ID }))
    );
    expect(getBrowserPosition).not.toHaveBeenCalled();
  });

  test("the owner sees the friteries near their position, each with its distance and whether it is open", async () => {
    (getBrowserPosition as jest.Mock).mockResolvedValue({ latitude: 50.67, longitude: 4.61 });
    (getFriteriesNear as jest.Mock).mockResolvedValue([moustache, usual, passion]);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    const picker = within(screen.getByRole("dialog", { name: "Choisir une friterie" }));
    const lines = (await picker.findAllByRole("listitem")).map((line) => line.textContent);
    expect(lines).toEqual([
      "Chez MoustacheOttignies · 0,4 kmOuverte aujourd'hui",
      "Friterie de la gareMont-Saint-Guibert · 3,0 kmOuverte aujourd'huiChoisie",
      "Passion FritesWalhain · 7,1 kmFermée aujourd'hui",
    ]);
    expect(picker.getByRole("button", { name: /Friterie de la gare/ })).toHaveAttribute("aria-pressed", "true");
    expect(getFriteriesNear).toHaveBeenCalledWith({ latitude: 50.67, longitude: 4.61 });
    expect(picker.queryByText(/position n'est pas disponible/)).not.toBeInTheDocument();
  });

  test("the friterie picked is named in the create block, is the one checked for opening, and goes in the session", async () => {
    (getBrowserPosition as jest.Mock).mockResolvedValue({ latitude: 50.67, longitude: 4.61 });
    (getFriteriesNear as jest.Mock).mockResolvedValue([moustache, usual]);
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    openFriteriePicker();

    fireEvent.click(await screen.findByRole("button", { name: /Chez Moustache/ }));
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(createBlock().getByText("Friterie : Chez Moustache")).toBeInTheDocument();
    expect(useFriterie).toHaveBeenLastCalledWith("moustache-id");
    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: "moustache-id" }))
    );
  });

  test("when the browser gives no position, the list is the one around the usual friterie, and says so", async () => {
    (getBrowserPosition as jest.Mock).mockResolvedValue(null);
    (getFriteriesNear as jest.Mock).mockResolvedValue([usual, moustache]);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    expect(await screen.findByRole("button", { name: /Chez Moustache/ })).toBeInTheDocument();
    expect(getFriteriesNear).toHaveBeenCalledWith({ latitude: 50.6375544, longitude: 4.6134811 });
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Votre position n'est pas disponible. Voici les friteries autour de la Friterie de la gare, avec leur distance depuis celle-ci."
    );
  });

  test("the jumping fries show while the friteries are looked for", () => {
    (getBrowserPosition as jest.Mock).mockImplementation(noAnswer);
    render(<StartPage userId="owner" />);

    openFriteriePicker();

    expect(within(screen.getByRole("dialog")).getAllByTestId("fry")).toHaveLength(3);
  });

  test("when Fritzy does not list the friteries, the picker says so and a session can still be created", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getBrowserPosition as jest.Mock).mockResolvedValue(null);
    (getFriteriesNear as jest.Mock).mockRejectedValue(new Error("Erreur HTTP: 503"));
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    openFriteriePicker();

    expect(await screen.findByRole("alert")).toHaveTextContent("Fritzy ne donne pas la liste des friteries.");
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    await waitFor(() =>
      expect(createSession).toHaveBeenCalledWith(expect.objectContaining({ friterieId: USUAL_FRITERIE_ID }))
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
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: { isOrderableToday: true }, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenue sur OnlyFries !");
    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte dort" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("while the friterie status loads, no mascot shows yet", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: true });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenue sur OnlyFries !");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  test("when Fritzy gives no status, the welcome mascot greets and no closed banner shows", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: null, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("when the friterie is closed, the asleep mascot takes the welcome one's place and a banner says when it reopens", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "La mascotte dort" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte salue de la main" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("FERMÉ");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La friterie est fermée. Elle rouvre mercredi 6 janvier à 11h30."
    );
  });

  test("when the friterie is closed, asking for a session opens a confirmation and creates nothing yet", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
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
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedWithUnknownReopening, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);

    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    const dialog = screen.getByRole("dialog", { name: "La friterie est fermée" });
    expect(within(dialog).getByText("Créer la session quand même ?")).toBeInTheDocument();
  });

  test("Annuler closes the confirmation and creates nothing", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("Escape closes the confirmation and creates nothing", () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
    render(<StartPage userId="owner" />);
    fillInNewSession({ iban: "BE68539007547034", beneficiaryName: "Ada Lovelace" });
    fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("confirming in the window creates the session", async () => {
    (useFriterie as jest.Mock).mockReturnValue({ friterieStatus: closedUntilWednesday, isFriterieStatusLoading: false });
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
        friterieId: USUAL_FRITERIE_ID,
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
