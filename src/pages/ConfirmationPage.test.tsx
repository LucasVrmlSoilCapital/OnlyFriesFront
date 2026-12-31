import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ConfirmationPage } from "./ConfirmationPage";
import { closeSession, getSession, reopenSession, setSessionIsOrdered } from "../api/sessions";
import { setOrderIsPaid } from "../api/orders";
import { SessionClosedError } from "../api/sessionClosedError";
import { toDataURL } from "qrcode";

jest.mock("../api/sessions");
jest.mock("../api/orders");
jest.mock("../api/gameScores", () => ({ getSessionPodium: () => Promise.resolve([]) }));
jest.mock("qrcode");
jest.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "ada", email: "ada@example.com" } }),
}));

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
const mockNavigate = jest.fn();
let mockSessionCode = "OPEN01";
jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) => (
      <a href={to} className={className}>
        {children}
      </a>
    ),
    useParams: () => ({ sessionCode: mockSessionCode }),
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

// Positions dans le contenu d'un QR code SEPA
const BENEFICIARY_NAME_LINE = 5;
const REMITTANCE_LINE = 10;

const POLLING_INTERVAL_MS = 5000;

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

// Les classes et les signes de l'ancien style : dégradés, couleurs hors des tokens, emojis.
const OLD_STYLE_PATTERN = /gradient|text-brand|(bg|text|border)-(cream|primary|warm|secondary|neutral|success|error|warning)-|\p{Extended_Pictographic}/u;

const sessionNotOrderedYet = {
  code: "OPEN01",
  created_at: "2027-01-08T11:00:00+00:00",
  is_closed: false,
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

// Ada crée la session : sa commande est aussi dans celles que seul le propriétaire reçoit.
const ownerSession = { ...sessionNotOrderedYet, users_command: [sessionNotOrderedYet.user_command] };

const closedSession = { ...sessionNotOrderedYet, is_closed: true, owner_name: "Grace Hopper" };

const closedOwnerSession = { ...ownerSession, is_closed: true };

// jsdom n'a pas de matchMedia : l'écran répond à la requête sur le pointeur et sur la largeur minimale.
const givenScreen = ({ hasFinePointer, width }: { hasFinePointer: boolean; width: number }) => {
  window.matchMedia = (query: string) => {
    const [, minimumWidth = "0"] = query.match(/min-width: (\d+)px/) ?? [];
    const matches = (!query.includes("pointer: fine") || hasFinePointer) && width >= Number(minimumWidth);

    return { matches, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
  };
};

const gameButton = () => screen.queryByRole("button", { name: "Jouer en attendant" });

const paidSession = {
  ...sessionNotOrderedYet,
  user_command: { ...sessionNotOrderedYet.user_command, has_refund: true },
};

const confirmThePayment = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "J'ai payé" }));
};

// La pluie part d'un effet, après l'affichage du titre : avant de dire qu'il ne pleut pas, on laisse les effets passer.
const letEffectsRun = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

const confirmTheGroupOrder = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Confirmer que la commande est passée" }));

describe("ConfirmationPage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.spyOn(window, "confirm");
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    (toDataURL as jest.Mock).mockResolvedValue("data:image/png;base64,qr");
    givenScreen({ hasFinePointer: true, width: 1440 });
  });

  test("a person can pay by QR code and mark their order as paid before the session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("QR Code SEPA")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "J'ai payé" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "J'ai payé" }));

    expect(await screen.findByText("Vous avez confirmé avoir payé 3,10 €")).toBeInTheDocument();
    expect(setOrderIsPaid).toHaveBeenCalledWith("OPEN01");
  });

  test("the QR code carries the session code and the person as payment reference", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("QR Code SEPA");
    const [qrPayload] = (toDataURL as jest.Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 Ada Lovelace");
  });

  test("the payment reference shows the account email when the person has no name", async () => {
    const { user_name, ...commandWithoutUserName } = sessionNotOrderedYet.user_command;
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: commandWithoutUserName },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("QR Code SEPA");
    const [qrPayload] = (toDataURL as jest.Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 ada@example.com");
  });

  test("the QR code carries the beneficiary name of the session", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "Grace Hopper" },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("QR Code SEPA");
    const [qrPayload] = (toDataURL as jest.Mock).mock.calls[0];
    expect(qrPayload.split("\n")[BENEFICIARY_NAME_LINE]).toBe("GRACE HOPPER");
  });

  test("a session the company pays for shows no payment step and no service fee", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByText("Récapitulatif de votre commande");
    expect(screen.queryByRole("button", { name: "J'ai payé" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Scannez ce QR Code/)).not.toBeInTheDocument();
    expect(screen.queryByText("Frais de service Fritzy")).not.toBeInTheDocument();
  });

  test("an unpaid order is shown as left out once the session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande non incluse" })).toBeInTheDocument();
    expect(screen.getByText(/n'a pas été incluse dans la commande groupée/)).toBeInTheDocument();
    expect(screen.queryByText("Commande confirmée !")).not.toBeInTheDocument();
    expect(screen.queryByText(/envoyée avec succès/)).not.toBeInTheDocument();
    expect(screen.queryByAltText("QR Code SEPA")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "J'ai payé" })).not.toBeInTheDocument();
  });

  test("a paid order is confirmed once the session is ordered", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande confirmée !" })).toBeInTheDocument();
  });

  test("an order the company pays for is confirmed once the session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande confirmée !" })).toBeInTheDocument();
  });

  test("the owner's own order is never shown as left out", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande passée !" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Commande non incluse" })).not.toBeInTheDocument();
  });

  test("a click on J'ai payé asks the person to confirm before anything is marked", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));

    const dialog = screen.getByRole("dialog", { name: "Vous avez bien payé ?" });
    expect(dialog).toHaveTextContent("Après ce clic, votre commande n'est plus modifiable.");
    expect(within(dialog).getByRole("button", { name: "Annuler" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "J'ai payé" })).toBeInTheDocument();
    expect(window.confirm).not.toHaveBeenCalled();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
  });

  test("an order stays unpaid and editable when the person cancels the confirmation", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
    expect(screen.getByText("Retour au menu")).toBeInTheDocument();
  });

  test("Escape closes the confirmation and marks nothing", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
  });

  test("a paid order offers no edit and says to contact the administrator", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText(/contactez l'administrateur de la session/)).toBeInTheDocument();
    expect(screen.queryByText("Retour au menu")).not.toBeInTheDocument();
  });

  test("an unpaid order asks for the payment instead of reading as done", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    expect(
      await screen.findByRole("heading", { name: "Plus qu'une étape : payez votre commande" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Votre commande ne sera envoyée à la friterie qu'une fois payée.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Commande ajoutée !" })).not.toBeInTheDocument();
    expect(screen.queryByText("En attente de confirmation")).not.toBeInTheDocument();
    expect(screen.queryByText(/que si vous la payez/)).not.toBeInTheDocument();
  });

  test("an unpaid order shows the mascot that asks for the payment", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje tend la main, un euro dans chaque œil");
    expect(mascot).toHaveAttribute("src", "/mascot/to-pay.svg");
  });

  test("a paid order shows the mascot that hugs a heart", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje serre un cœur dans ses bras");
    expect(mascot).toHaveAttribute("src", "/mascot/hug.svg");
  });

  test("an order left out shows the sad mascot", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje pleure, ses frites sont ramollies");
    expect(mascot).toHaveAttribute("src", "/mascot/sad.svg");
  });

  test("the payment of an unpaid order comes before the order summary", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const payButton = await screen.findByRole("button", { name: "J'ai payé" });
    const summaryHeading = screen.getByText("Récapitulatif de votre commande");
    expect(payButton.compareDocumentPosition(summaryHeading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("a paid order reads as paid and waiting for the group order", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande payée !" })).toBeInTheDocument();
    expect(screen.getByText("En attente de confirmation")).toBeInTheDocument();
    expect(screen.getByText(/n'est plus modifiable/)).toBeInTheDocument();
  });

  test("an order the company pays for reads as added while the session is open", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande ajoutée !" })).toBeInTheDocument();
    expect(screen.getByText("En attente de confirmation")).toBeInTheDocument();
  });

  test("a participant waiting on the page sees the group order being placed", async () => {
    jest.useFakeTimers();
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };

    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Commande payée !" });

    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });
    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { name: "Commande confirmée !" })).toBeInTheDocument();
    jest.useRealTimers();
  });

  test("an unpaid order from before pay-first can still be paid once the session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, created_at: "2026-12-18T11:00:00+00:00", is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("QR Code SEPA")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "J'ai payé" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Commande confirmée !" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Commande non incluse" })).not.toBeInTheDocument();
  });

  test("the order summary is a receipt with the person's name, each item with its choices, and the total", async () => {
    const chickenBurger = {
      id: 2,
      uuid_fritzy: "burger",
      name: "Chicken burger",
      price: 4,
      number: 2,
      comment: "Bien cuit",
      price_total: 9,
      extras: [
        { group_uuid: "sauce", group_name: { fr: "Sauce" }, option_uuid: "sauce", selection_id: 1, choice_name: { fr: "Algérienne" }, qty: 1, price_unit: 0, price_total: 0 },
        { group_uuid: "extras", group_name: { fr: "Suppléments" }, option_uuid: "extras", selection_id: 2, choice_name: { fr: "Fromage" }, qty: 1, price_unit: 0.5, price_total: 1 },
      ],
    };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: { ...sessionNotOrderedYet.user_command, items: [chickenBurger] } },
    });

    render(<ConfirmationPage userId="ada" />);

    const receipt = await screen.findByRole("region", { name: "Récapitulatif de votre commande" });
    expect(receipt).toHaveTextContent("Ada Lovelace");
    const line = within(receipt).getByRole("listitem");
    expect(line).toHaveTextContent("2×Chicken burger");
    expect(line).toHaveTextContent("4,00 € pièce");
    expect(within(line).getByText("Algérienne (Sauce)")).toBeInTheDocument();
    expect(within(line).getByText("Fromage (Suppléments) +1,00 €")).toBeInTheDocument();
    expect(within(line).getByText("Note : Bien cuit")).toBeInTheDocument();
    expect(line).toHaveTextContent("9,00 €");
    expect(within(receipt).getByTestId("receipt-fee")).toHaveTextContent("0,10 €");
    expect(within(receipt).getByTestId("receipt-total")).toHaveTextContent("9,10 €");
    expect(within(receipt).queryByRole("button")).not.toBeInTheDocument();
  });

  test("an order to pay shows nothing of the old style", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    const { container } = render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("QR Code SEPA");
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("a paid order that is sent shows nothing of the old style", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });

    const { container } = render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande confirmée !" });
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("the top of the owner's view shows nothing of the old style and keeps the instructions", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    const { container } = render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Instructions pour l'administrateur" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Quand tout le monde a commandé et payé, clôturez les commandes en bas de page. Le lien Fritzy apparaît ensuite."
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Récapitulatif de votre commande" })).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "La session" })).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("while the page loads, the jumping fries are alone in the middle of the yellow page", () => {
    (getSession as jest.Mock).mockReturnValue(new Promise(() => {}));

    const { container } = render(<ConfirmationPage userId="ada" />);

    const loadingScreen = screen.getByTestId("confirmation-loading-screen");
    expect(loadingScreen).toHaveClass("bg-page", "flex-1", "items-center", "justify-center");
    expect(within(loadingScreen).getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByText(/Chargement des détails/)).not.toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("the link back to the menu has its own place above the mascot, not over it", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje tend la main, un euro dans chaque œil");
    const backLink = screen.getByRole("link", { name: "Retour au menu" });
    expect(backLink.compareDocumentPosition(mascot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(backLink).not.toHaveClass("absolute");
    expect(backLink).toHaveAttribute("href", "/session/OPEN01");
  });

  test("while the payment is being marked, the button says so and cannot be clicked again", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "J'ai payé" }));

    expect(screen.getByRole("button", { name: /Confirmation en cours/ })).toBeDisabled();
  });

  test("the mascot bounces when the person confirms the payment", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "J'ai payé" }));

    const mascot = await screen.findByAltText("Bintje serre un cœur dans ses bras");
    expect(mascot).toHaveClass("motion-safe:animate-mascot-bounce");
  });

  test("the mascot stays still when the page opens on an order already paid", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje serre un cœur dans ses bras");
    expect(mascot).not.toHaveClass("motion-safe:animate-mascot-bounce");
  });

  test("a Payé sticker pops onto the order summary when the person confirms the payment", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "J'ai payé" }));
    expect(screen.queryByText("Payé")).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "J'ai payé" }));

    expect(await screen.findByText("Payé")).toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("the Payé sticker shows without animation when the page opens on an order already paid", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText("Payé")).not.toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("the payment request says how much to pay, to whom and on which account", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "Grace Hopper" },
    });

    render(<ConfirmationPage userId="ada" />);

    const request = await screen.findByText(/Scannez ce QR Code/);
    expect(request).toHaveTextContent(
      "pour payer 3,10 € à Grace Hopper sur le compte suivant : BE68539007547034"
    );
  });

  test("the owner's page is yellow down to the bottom, around the session details too", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    const sessionTitle = await screen.findByRole("heading", { name: "La session" });
    const page = screen.getByTestId("confirmation-page");
    expect(page).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(page).toContainElement(sessionTitle);
  });

  test("on the owner's page, the session section is wider than the top of the page", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    const sessionTitle = await screen.findByRole("heading", { name: "La session" });
    const sessionSection = screen.getByTestId("session-section");
    expect(sessionSection).toHaveClass("mx-auto", "max-w-6xl", "px-edge");
    expect(sessionSection).toContainElement(sessionTitle);
    expect(sessionSection).not.toContainElement(screen.getByRole("heading", { level: 1 }));
  });

  test("on the owner's page, the link back to the menu starts on the left edge of the session section", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "La session" });
    // Même largeur, même marge et même centrage que la section : les deux bords gauches coïncident.
    expect(screen.getByTestId("back-to-menu")).toHaveClass("mx-auto", "w-full", "max-w-6xl", "px-edge", "text-left");
    expect(screen.getByTestId("back-to-menu")).toContainElement(screen.getByRole("link", { name: "Retour au menu" }));
  });

  test("on a participant's page, the link back to the menu starts on the left edge of the column", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("link", { name: "Retour au menu" });
    expect(screen.getByTestId("back-to-menu")).toHaveClass("mx-auto", "w-full", "max-w-xl", "px-edge", "text-left");
  });

  test("when the owner confirms, the mascot bounces into carrying the order and the title says it is placed", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    expect(await screen.findByAltText("Bintje serre un cœur dans ses bras")).toBeInTheDocument();

    await confirmTheGroupOrder();

    const mascot = await screen.findByAltText("Bintje porte la commande dans un sac");
    expect(mascot).toHaveAttribute("src", "/mascot/carrying.svg");
    expect(mascot).toHaveClass("motion-safe:animate-mascot-bounce");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Commande passée !");
    expect(screen.getByText("Il ne reste plus qu'à aller la chercher.")).toBeInTheDocument();
  });

  test("an owner who opens a session already ordered sees no instructions and no link back to the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "La session" });
    expect(screen.queryByRole("heading", { name: "Instructions pour l'administrateur" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Retour au menu" })).not.toBeInTheDocument();
  });

  test("an owner who opens a session already ordered sees the order carried, without the bounce", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje porte la commande dans un sac");
    expect(mascot).not.toHaveClass("motion-safe:animate-mascot-bounce");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Commande passée !");
    expect(screen.getByText("Il ne reste plus qu'à aller la chercher.")).toBeInTheDocument();
  });

  test("the owner of a closed session is told to order on Fritzy, and sees no instructions and no link back to the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Commandes clôturées");
    expect(screen.getByText("Passez la commande sur Fritzy, puis confirmez-la en bas de page.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje serre un cœur dans ses bras")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Instructions pour l'administrateur" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Retour au menu" })).not.toBeInTheDocument();
  });

  test("the top of the page turns to closed when the owner closes the orders", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });
    (closeSession as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: "Clôturer les commandes" }));

    expect(await screen.findByRole("heading", { name: "Commandes clôturées" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Instructions pour l'administrateur" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Retour au menu" })).not.toBeInTheDocument();
  });

  test("the top of the page turns back to open when the owner reopens the orders", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });
    (reopenSession as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: "Rouvrir les commandes" }));

    expect(await screen.findByRole("heading", { name: "Commande ajoutée !" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Instructions pour l'administrateur" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour au menu" })).toBeInTheDocument();
    expect(screen.getByAltText("Bintje serre un cœur dans ses bras")).toBeInTheDocument();
  });

  test("the top of the owner's page follows a closing made on another device", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: "Clôturer les commandes" });
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });

    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Commandes clôturées");
    jest.useRealTimers();
  });

  test("the top of the owner's page follows a confirmation made on another device, without the bounce", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: "Confirmer que la commande est passée" });
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedOwnerSession, is_ordered: true } });

    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Commande passée !");
    expect(screen.getByAltText("Bintje porte la commande dans un sac")).not.toHaveClass(
      "motion-safe:animate-mascot-bounce"
    );
    jest.useRealTimers();
  });

  test("a failed confirmation leaves the mascot and the title as they were", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as jest.Mock).mockRejectedValue(new Error("Error setting session as ordered"));
    render(<ConfirmationPage userId="ada" />);

    await confirmTheGroupOrder();

    await screen.findByRole("alert");
    expect(screen.getByAltText("Bintje serre un cœur dans ses bras")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Commandes clôturées");
  });

  test("a participant who paid reads that the orders are closed and that the owner places the order", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedSession, user_command: paidCommand } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande payée !" })).toBeInTheDocument();
    expect(screen.getByText("Les commandes sont clôturées. Grace Hopper passe la commande.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje serre un cœur dans ses bras")).toHaveAttribute("src", "/mascot/hug.svg");
  });

  test("a participant who did not mark their order as paid reads that it is too late, with no way to pay", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedSession });

    render(<ConfirmationPage userId="ada" />);

    expect(
      await screen.findByRole("heading", { name: "Trop tard, les commandes sont clôturées" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Votre commande n'est pas payée, elle ne sera pas incluse. Si vous avez déjà envoyé l'argent, prévenez Grace Hopper tout de suite."
      )
    ).toBeInTheDocument();
    expect(screen.getByAltText("Bintje pleure, ses frites sont ramollies")).toHaveAttribute("src", "/mascot/sad.svg");
    expect(screen.queryByAltText("QR Code SEPA")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "J'ai payé" })).not.toBeInTheDocument();
  });

  test("an unpaid participant of a closed session gets no link back to the menu", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Trop tard, les commandes sont clôturées" });
    expect(screen.queryByRole("link", { name: "Retour au menu" })).not.toBeInTheDocument();
  });

  test("in a closed session the company pays for, a participant reads the same texts as a participant who paid", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedSession, is_paid_by_company: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande payée !" })).toBeInTheDocument();
    expect(screen.getByText("Les commandes sont clôturées. Grace Hopper passe la commande.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje serre un cœur dans ses bras")).toBeInTheDocument();
  });

  test("an owner without a name is named by their email in a closed session", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedSession, owner_name: null } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText(/prévenez owner@example.com tout de suite/)).toBeInTheDocument();
  });

  test("a participant waiting on the page sees the session closing", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByAltText("QR Code SEPA");

    (getSession as jest.Mock).mockResolvedValue({ session: closedSession });
    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { name: "Trop tard, les commandes sont clôturées" })).toBeInTheDocument();
    expect(screen.queryByAltText("QR Code SEPA")).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  test("a participant waiting on the page can pay again once the session reopens", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue({ session: closedSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Trop tard, les commandes sont clôturées" });

    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(await screen.findByAltText("QR Code SEPA")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "J'ai payé" })).toBeInTheDocument();
    jest.useRealTimers();
  });

  test("a J'ai payé refused because the session is closed shows at once that it is too late", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockRejectedValue(new SessionClosedError());
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    expect(
      await screen.findByRole("heading", { name: "Trop tard, les commandes sont clôturées" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "J'ai payé" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a J'ai payé that fails for any reason other than a closed session shows a red banner under the button", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockRejectedValue(new Error("Error marking the order as paid"));
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("Le paiement n'a pas pu être enregistré. Réessayez.");
    const payButton = screen.getByRole("button", { name: "J'ai payé" });
    expect(payButton.compareDocumentPosition(banner)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("the red banner of a failed J'ai payé leaves at the next try", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockRejectedValue(new Error("Error marking the order as paid"));
    render(<ConfirmationPage userId="ada" />);
    await confirmThePayment();
    await screen.findByRole("alert");

    (setOrderIsPaid as jest.Mock).mockReturnValue(new Promise(() => {}));
    await confirmThePayment();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("an order left out says to ask the owner for the money back", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...closedSession, is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Commande non incluse" })).toBeInTheDocument();
    expect(
      screen.getByText(/Si vous avez déjà envoyé l'argent, demandez à Grace Hopper de vous rembourser\./)
    ).toBeInTheDocument();
  });

  test("a participant with no cart in a closed session is sent to the too late page", async () => {
    const emptyCommand = { ...sessionNotOrderedYet.user_command, items: [] };
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closedSession, user_command: emptyCommand } });

    render(<ConfirmationPage userId="ada" />);

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  test("an owner with no cart in a closed session stays on the page and can reopen the orders", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...closedOwnerSession, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: "Rouvrir les commandes" })).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("an owner with no cart in an ordered session stays on the page with the session details", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...ownerSession, is_ordered: true, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("region", { name: "Résumé total" })).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("a person who never joined an ordered session is sent to the too late page", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: null },
    });

    render(<ConfirmationPage userId="ada" />);

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
  });

  test("an unpaid order from before pay-first can still be paid once its closed session is ordered", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...closedSession, created_at: "2026-12-18T11:00:00+00:00", is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("QR Code SEPA")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "J'ai payé" })).toBeInTheDocument();
  });

  test("an owner who orders nothing reads that their session is open", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...ownerSession, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Votre session est ouverte");
    expect(screen.getByText("Vous êtes l'administrateur de cette session.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Commande ajoutée !" })).not.toBeInTheDocument();
  });

  test("while the session is open, an owner with an order reads that their order is added", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Commande ajoutée !");
    expect(
      screen.getByText(
        "Parfait ! Vous êtes maintenant l'administrateur de cette session. Votre commande a été ajoutée avec succès."
      )
    ).toBeInTheDocument();
  });

  test("an owner who orders nothing closes the session and confirms the group order", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    const paidParticipantCommand = { ...ownerSession.user_command, user_id: "grace", user_name: "Grace Hopper", has_refund: true };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...ownerSession, user_command: emptyCommand, users_command: [emptyCommand, paidParticipantCommand] },
    });
    (closeSession as jest.Mock).mockResolvedValue({});
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: "Clôturer les commandes" }));
    await confirmTheGroupOrder();

    expect(await screen.findByRole("heading", { name: "Commande passée !" })).toBeInTheDocument();
    expect(closeSession).toHaveBeenCalledWith("OPEN01");
    expect(setSessionIsOrdered).toHaveBeenCalledWith("OPEN01");
  });

  test("a person who has paid can play while the group order is not placed yet", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: "Jouer en attendant" })).toBeInTheDocument();
  });

  test("a person who has paid can play once the group order is placed", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: "Jouer en attendant" })).toBeInTheDocument();
  });

  test("a person who has just paid gets the game at once", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    expect(await screen.findByRole("button", { name: "Jouer en attendant" })).toBeInTheDocument();
  });

  test("a person who still has to pay has no game", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("button", { name: "J'ai payé" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("the owner, who has nothing to pay, can play once their order is sent", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: "Jouer en attendant" })).toBeInTheDocument();
  });

  test("on the owner's page, the game comes below the session section", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);
    const button = await screen.findByRole("button", { name: "Jouer en attendant" });

    const sessionSection = screen.getByTestId("session-section");
    expect(sessionSection.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("a person in a session paid by the company can play once their order is sent", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_paid_by_company: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: "Jouer en attendant" })).toBeInTheDocument();
  });

  test("the owner without an order of their own has no game", async () => {
    const emptyCommand = { ...sessionNotOrderedYet.user_command, items: [] };
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Votre session est ouverte" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a phone has no game", async () => {
    givenScreen({ hasFinePointer: false, width: 375 });
    (getSession as jest.Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande payée !" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a touch tablet has no game, even with a wide screen", async () => {
    givenScreen({ hasFinePointer: false, width: 1440 });
    (getSession as jest.Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande payée !" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a narrow window has no game, even with a mouse", async () => {
    givenScreen({ hasFinePointer: true, width: 800 });
    (getSession as jest.Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande payée !" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a rain of fries falls when the owner confirms the group order", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: "Confirmer que la commande est passée" });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();

    await confirmTheGroupOrder();

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a participant gets the rain when their open page learns that the order is placed", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue({ session: paidSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Commande payée !" });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByTestId("fry-rain")).toBeInTheDocument();
    jest.useRealTimers();
  });

  test("a participant gets the rain when they open the page of a placed order", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a participant left out of the group order gets no rain", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande non incluse" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
  });

  test("the rain does not fall again when the page is opened a second time", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    const view = render(<ConfirmationPage userId="ada" />);
    await screen.findByTestId("fry-rain");
    view.unmount();

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Commande confirmée !" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
  });

  test("the rain of one session does not take away the rain of another one", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    mockSessionCode = "LAST01";
    const { unmount: leaveLastSessionPage } = render(<ConfirmationPage userId="ada" />);
    await screen.findByTestId("fry-rain");
    leaveLastSessionPage();
    mockSessionCode = "OPEN01";

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a person who shares the browser with another one still gets their own rain", async () => {
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    const { unmount: leaveGracePage } = render(<ConfirmationPage userId="grace" />);
    await screen.findByTestId("fry-rain");
    leaveGracePage();

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("the rain of a page in a hidden tab waits until the person looks at it", async () => {
    const visibility = jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    (getSession as jest.Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Commande confirmée !" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();

    visibility.mockReturnValue("visible");
    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByTestId("fry-rain")).toBeInTheDocument();
    visibility.mockRestore();
  });
});
