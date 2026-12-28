import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StartPage } from "./StartPage";
import { getUser } from "../api/auth";
import { createSession } from "../api/sessions";
import { useFriterieStatus } from "../hooks/useFriterieStatus";

jest.mock("../api/auth");
jest.mock("../api/sessions");
jest.mock("../hooks/useFriterieStatus");

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

// Le mercredi 6 janvier 2027 à 11h30.
const closedUntilWednesday = { isOrderableToday: false, reopensAt: new Date(2027, 0, 6, 11, 30) };

const closedWithUnknownReopening = { isOrderableToday: false, reopensAt: null };

const fillInNewSession = () => {
  fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });
  fireEvent.change(screen.getByLabelText("Nom du bénéficiaire"), { target: { value: "Ada Lovelace" } });
};

const askToCreateSession = () => {
  fillInNewSession();
  fireEvent.click(screen.getByRole("button", { name: "Créer la session" }));
};

describe("StartPage", () => {
  beforeEach(() => {
    (useFriterieStatus as jest.Mock).mockReturnValue(null);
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
    fireEvent.click(screen.getByRole("checkbox", { name: "La société paie" }));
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

  test("a session cannot be created without a beneficiary name", () => {
    render(<StartPage userId="owner" />);

    fireEvent.change(screen.getByLabelText("IBAN"), { target: { value: "BE68539007547034" } });

    expect(screen.getByRole("button", { name: "Créer la session" })).toBeDisabled();
  });

  test("the welcome mascot greets beside the title, with no closed banner, when the friterie is open", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue({ isOrderableToday: true });

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Bienvenue sur OnlyFries !");
    expect(screen.getByRole("img", { name: "La mascotte salue de la main" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte dort" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("when the friterie is closed, the asleep mascot takes the welcome one's place and a banner says when it reopens", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedUntilWednesday);

    render(<StartPage userId="owner" />);

    expect(screen.getByRole("img", { name: "La mascotte dort" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "La mascotte salue de la main" })).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("FERMÉ");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La friterie est fermée. Elle rouvre mercredi 6 janvier à 11h30."
    );
  });


  test("when the friterie is closed, asking for a session opens a confirmation and creates nothing yet", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedUntilWednesday);
    render(<StartPage userId="owner" />);

    askToCreateSession();

    const dialog = screen.getByRole("dialog", { name: "La friterie est fermée" });
    expect(dialog).toHaveTextContent("Elle rouvre mercredi 6 janvier à 11h30. Créer la session quand même ?");
    expect(within(dialog).getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Créer la session" })).toBeInTheDocument();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("the confirmation only asks the question when the reopening date is unknown", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedWithUnknownReopening);
    render(<StartPage userId="owner" />);

    askToCreateSession();

    const dialog = screen.getByRole("dialog", { name: "La friterie est fermée" });
    expect(dialog).toHaveTextContent("Créer la session quand même ?");
    expect(dialog).not.toHaveTextContent("Elle rouvre");
  });

  test("Annuler closes the confirmation and creates nothing", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedUntilWednesday);
    render(<StartPage userId="owner" />);
    askToCreateSession();

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("Escape closes the confirmation and creates nothing", () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedUntilWednesday);
    render(<StartPage userId="owner" />);
    askToCreateSession();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  test("confirming in the window creates the session", async () => {
    (useFriterieStatus as jest.Mock).mockReturnValue(closedUntilWednesday);
    (getUser as jest.Mock).mockResolvedValue({ data: { user: { id: "owner" } } });
    (createSession as jest.Mock).mockResolvedValue({ data: { code: "OPEN01" } });
    render(<StartPage userId="owner" />);
    askToCreateSession();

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

});
