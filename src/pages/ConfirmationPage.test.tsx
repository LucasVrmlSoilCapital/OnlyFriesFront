import { fireEvent, render, screen } from "@testing-library/react";
import { ConfirmationPage } from "./ConfirmationPage";
import { getSession } from "../api/sessions";
import { setRefund } from "../api/orders";

jest.mock("../api/sessions");
jest.mock("../api/orders");
jest.mock("qrcode", () => ({ toDataURL: async () => "data:image/png;base64,qr" }));
jest.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "ada" } }),
}));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ children }: { children: React.ReactNode }) => <a href="/">{children}</a>,
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => () => {},
  }),
  { virtual: true }
);

const friesAt3Euros = {
  id: 1,
  uuid_fritzy: "fries",
  name: "Moyen ravier",
  price: 3,
  number: 1,
  comment: "",
  price_total: 3,
  extras: [],
};

const sessionNotOrderedYet = {
  code: "OPEN01",
  is_ordered: false,
  owner_iban: "BE68539007547034",
  owner_email: "owner@example.com",
  user_command: {
    user_id: "ada",
    user_name: "Ada Lovelace",
    user_email: "ada@work.example.com",
    has_refund: false,
    items: [friesAt3Euros],
  },
  users_command: [],
};

describe("ConfirmationPage", () => {
  test("a person can pay by QR code and mark their order as paid before the session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setRefund as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("QR Code SEPA")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "J'ai payé" }));

    expect(await screen.findByText("Vous avez confirmé avoir payé 3.10€")).toBeInTheDocument();
    expect(setRefund).toHaveBeenCalledWith("OPEN01");
  });
});
