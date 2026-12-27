import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StartPage } from "./StartPage";
import { getUser } from "../api/auth";
import { createSession } from "../api/sessions";

jest.mock("../api/auth");
jest.mock("../api/sessions");
jest.mock("../hooks/useFriterieStatus", () => ({ useFriterieStatus: () => null }));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

describe("StartPage", () => {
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
});
