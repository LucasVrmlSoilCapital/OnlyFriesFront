import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ConfirmationPage } from "./ConfirmationPage";
import { closeSession, getSession, reopenSession, setSessionIsOrdered } from "../api/sessions";
import { setOrderIsPaid } from "../api/orders";
import { SessionClosedError } from "../api/sessionClosedError";
import { toDataURL } from "qrcode";
import type { Mock } from "vitest";
import { renderIn } from "../testLanguage";

vi.mock("../api/sessions");
vi.mock("../api/orders");
vi.mock("../api/gameScores", () => ({ getSessionPodium: () => Promise.resolve([]) }));
vi.mock("qrcode");
let mockUserEmail: string | undefined;
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "ada", email: mockUserEmail } }),
}));

const mockNavigate = vi.fn();
let mockSessionCode = "OPEN01";
vi.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) => (
      <a href={to} className={className}>
        {children}
      </a>
    ),
    useParams: () => ({ sessionCode: mockSessionCode }),
    useNavigate: () => mockNavigate,
  })
);

// Positions in the content of a SEPA QR code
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

// The classes and signs of the old style: gradients, colors outside the tokens, emojis.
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

// Ada creates the session: her order is also among those only the owner receives.
const ownerSession = { ...sessionNotOrderedYet, users_command: [sessionNotOrderedYet.user_command] };

const closedSession = { ...sessionNotOrderedYet, is_closed: true, owner_name: "Grace Hopper" };

const closedOwnerSession = { ...ownerSession, is_closed: true };

// Texts of the session page and the game, which are not in the language files yet.
const PLAY_WHILE_WAITING_BUTTON = "Jouer en attendant";
const SESSION_HEADING = "La session";
const CLOSE_ORDERS_BUTTON = "Clôturer les commandes";
const REOPEN_ORDERS_BUTTON = "Rouvrir les commandes";
const CONFIRM_GROUP_ORDER_BUTTON = "Confirmer que la commande est passée";
const TOTAL_SUMMARY_REGION = "Résumé total";

// jsdom has no matchMedia: the screen answers the query about the pointer and the minimum width.
const givenScreen = ({ hasFinePointer, width }: { hasFinePointer: boolean; width: number }) => {
  window.matchMedia = (query: string) => {
    const [, minimumWidth = "0"] = query.match(/min-width: (\d+)px/) ?? [];
    const matches = (!query.includes("pointer: fine") || hasFinePointer) && width >= Number(minimumWidth);

    return { matches, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
  };
};

const gameButton = () => screen.queryByRole("button", { name: PLAY_WHILE_WAITING_BUTTON });

const paidSession = {
  ...sessionNotOrderedYet,
  user_command: { ...sessionNotOrderedYet.user_command, has_refund: true },
};

const confirmThePayment = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "I have paid" }));
};

// The rain starts in an effect, after the title shows: before saying it does not rain, let the effects run.
const letEffectsRun = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

const confirmTheGroupOrder = async () =>
  fireEvent.click(await screen.findByRole("button", { name: CONFIRM_GROUP_ORDER_BUTTON }));

describe("ConfirmationPage", () => {
  beforeEach(() => {
    localStorage.clear();
    mockUserEmail = "ada@example.com";
    vi.spyOn(window, "confirm");
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    (toDataURL as Mock).mockResolvedValue("data:image/png;base64,qr");
    givenScreen({ hasFinePointer: true, width: 1440 });
  });

  test("a person can pay by QR code and mark their order as paid before the session is ordered", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("SEPA QR code")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "I have paid" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "I have paid" }));

    expect(await screen.findByText("You confirmed that you paid €3.10")).toBeInTheDocument();
    expect(setOrderIsPaid).toHaveBeenCalledWith("OPEN01");
  });

  test("while the QR code is being made, the page says so", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (toDataURL as Mock).mockReturnValue(new Promise(() => {}));

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText("Generating the QR code…")).toBeInTheDocument();
  });

  test("the QR code carries the session code and the person as payment reference", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("SEPA QR code");
    const [qrPayload] = (toDataURL as Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 Ada Lovelace");
  });

  test("the payment reference keeps the same form in French", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    renderIn("fr", <ConfirmationPage userId="ada" />);

    await screen.findByAltText("QR Code SEPA");
    const [qrPayload] = (toDataURL as Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 Ada Lovelace");
  });

  test("a person with no name and no email reads as User, and the payment reference says Utilisateur", async () => {
    mockUserEmail = undefined;
    const { user_name, ...commandWithoutUserName } = sessionNotOrderedYet.user_command;
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: commandWithoutUserName },
    });

    render(<ConfirmationPage userId="ada" />);

    const receipt = await screen.findByRole("region", { name: "Your order summary" });
    expect(receipt).toHaveTextContent("User");
    await screen.findByAltText("SEPA QR code");
    const [qrPayload] = (toDataURL as Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 Utilisateur");
  });

  test("the payment reference shows the account email when the person has no name", async () => {
    const { user_name, ...commandWithoutUserName } = sessionNotOrderedYet.user_command;
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: commandWithoutUserName },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("SEPA QR code");
    const [qrPayload] = (toDataURL as Mock).mock.calls[0];
    expect(qrPayload.split("\n")[REMITTANCE_LINE]).toBe("OnlyFries OPEN01 ada@example.com");
  });

  test("the QR code carries the beneficiary name of the session", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "Grace Hopper" },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("SEPA QR code");
    const [qrPayload] = (toDataURL as Mock).mock.calls[0];
    expect(qrPayload.split("\n")[BENEFICIARY_NAME_LINE]).toBe("GRACE HOPPER");
  });

  test("a session the company pays for shows no payment step and no service fee", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByText("Your order summary");
    expect(screen.queryByRole("button", { name: "I have paid" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Scan this QR code/)).not.toBeInTheDocument();
    expect(screen.queryByText("Fritzy service fee")).not.toBeInTheDocument();
  });

  test("an unpaid order is shown as left out once the session is ordered", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order not included" })).toBeInTheDocument();
    expect(screen.getByText(/was not included in the group order/)).toBeInTheDocument();
    expect(screen.queryByText("Order confirmed!")).not.toBeInTheDocument();
    expect(screen.queryByText(/has been sent/)).not.toBeInTheDocument();
    expect(screen.queryByAltText("SEPA QR code")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "I have paid" })).not.toBeInTheDocument();
  });

  test("a paid order is confirmed once the session is ordered", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order confirmed!" })).toBeInTheDocument();
    expect(screen.getByText("Great news! The group order has been confirmed and sent!")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order complete" })).toBeInTheDocument();
    expect(
      screen.getByText("Your order has been sent! You should get your delicious food soon.")
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Perfect!" })).toBeInTheDocument();
    expect(screen.getByText("Thanks for using OnlyFries!")).toBeInTheDocument();
  });

  test("an order the company pays for is confirmed once the session is ordered", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order confirmed!" })).toBeInTheDocument();
  });

  test("the owner's own order is never shown as left out", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order placed!" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Order not included" })).not.toBeInTheDocument();
  });

  test("a click on I have paid asks the person to confirm before anything is marked", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));

    const dialog = screen.getByRole("dialog", { name: "Have you paid?" });
    expect(dialog).toHaveTextContent("After this click, your order can no longer be changed.");
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "I have paid" })).toBeInTheDocument();
    expect(window.confirm).not.toHaveBeenCalled();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
  });

  test("an order stays unpaid and editable when the person cancels the confirmation", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
    expect(screen.getByText("Back to the menu")).toBeInTheDocument();
  });

  test("Escape closes the confirmation and marks nothing", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(setOrderIsPaid).not.toHaveBeenCalled();
  });

  test("a paid order offers no edit and says to contact the administrator", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText(/contact the session administrator/)).toBeInTheDocument();
    expect(screen.queryByText("Back to the menu")).not.toBeInTheDocument();
  });

  test("an unpaid order asks for the payment instead of reading as done", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    expect(
      await screen.findByRole("heading", { name: "One more step: pay for your order" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Your order is only sent to the friterie once it is paid.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Order added!" })).not.toBeInTheDocument();
    expect(screen.queryByText("Waiting for confirmation")).not.toBeInTheDocument();
  });

  test("an unpaid order shows the mascot that asks for the payment", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje holds out a hand, with a euro in each eye");
    expect(mascot).toHaveAttribute("src", "/mascot/to-pay.svg");
  });

  test("a paid order shows the mascot that hugs a heart", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje hugs a heart");
    expect(mascot).toHaveAttribute("src", "/mascot/hug.svg");
  });

  test("an order left out shows the sad mascot", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje is crying, the fries have gone soggy");
    expect(mascot).toHaveAttribute("src", "/mascot/sad.svg");
  });

  test("the payment of an unpaid order comes before the order summary", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const payButton = await screen.findByRole("button", { name: "I have paid" });
    const summaryHeading = screen.getByText("Your order summary");
    expect(payButton.compareDocumentPosition(summaryHeading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("a paid order reads as paid and waiting for the group order", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order paid!" })).toBeInTheDocument();
    expect(screen.getByText("Waiting for confirmation")).toBeInTheDocument();
    expect(screen.getByText(/can no longer be changed/)).toBeInTheDocument();
    expect(
      screen.getByText("Thanks for ordering on OnlyFries! Your order has been added to the session.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("The session administrator has to confirm that the group order has been placed.")
    ).toBeInTheDocument();
    expect(screen.getByText("Checking automatically every 5 seconds...")).toBeInTheDocument();
  });

  test("an order the company pays for reads as added while the session is open", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_paid_by_company: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order added!" })).toBeInTheDocument();
    expect(screen.getByText("Waiting for confirmation")).toBeInTheDocument();
  });

  test("a participant waiting on the page sees the group order being placed", async () => {
    vi.useFakeTimers();
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };

    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Order paid!" });

    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });
    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { name: "Order confirmed!" })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test("an unpaid order from before pay-first can still be paid once the session is ordered", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, created_at: "2026-12-18T11:00:00+00:00", is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("SEPA QR code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "I have paid" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order confirmed!" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Order not included" })).not.toBeInTheDocument();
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
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: { ...sessionNotOrderedYet.user_command, items: [chickenBurger] } },
    });

    render(<ConfirmationPage userId="ada" />);

    const receipt = await screen.findByRole("region", { name: "Your order summary" });
    expect(receipt).toHaveTextContent("Ada Lovelace");
    const line = within(receipt).getByRole("listitem");
    expect(line).toHaveTextContent("2×Chicken burger");
    expect(line).toHaveTextContent("€4.00 each");
    expect(within(line).getByText("Algérienne (Sauce)")).toBeInTheDocument();
    expect(within(line).getByText("Fromage (Suppléments) +€1.00")).toBeInTheDocument();
    expect(within(line).getByText("Note: Bien cuit")).toBeInTheDocument();
    expect(line).toHaveTextContent("€9.00");
    expect(within(receipt).getByTestId("receipt-fee")).toHaveTextContent("€0.10");
    expect(within(receipt).getByTestId("receipt-total")).toHaveTextContent("€9.10");
    expect(within(receipt).queryByRole("button")).not.toBeInTheDocument();
  });

  test("an order to pay shows nothing of the old style", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    const { container } = render(<ConfirmationPage userId="ada" />);

    await screen.findByAltText("SEPA QR code");
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("a paid order that is sent shows nothing of the old style", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: paidCommand },
    });

    const { container } = render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order confirmed!" });
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("the top of the owner's view shows nothing of the old style and keeps the instructions", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    const { container } = render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Instructions for the administrator" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "When everyone has ordered and paid, close the orders at the bottom of the page. The Fritzy link then appears."
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Your order summary" })).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: SESSION_HEADING })).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("while the page loads, the jumping fries are alone in the middle of the yellow page", () => {
    (getSession as Mock).mockReturnValue(new Promise(() => {}));

    const { container } = render(<ConfirmationPage userId="ada" />);

    const loadingScreen = screen.getByTestId("confirmation-loading-screen");
    expect(loadingScreen).toHaveClass("bg-page", "flex-1", "items-center", "justify-center");
    expect(within(loadingScreen).getAllByTestId("fry")).toHaveLength(3);
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("the link back to the menu has its own place above the mascot, not over it", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje holds out a hand, with a euro in each eye");
    const backLink = screen.getByRole("link", { name: "Back to the menu" });
    expect(backLink.compareDocumentPosition(mascot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(backLink).not.toHaveClass("absolute");
    expect(backLink).toHaveAttribute("href", "/session/OPEN01");
  });

  test("while the payment is being marked, the button says so and cannot be clicked again", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockReturnValue(new Promise(() => {}));
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "I have paid" }));

    expect(screen.getByRole("button", { name: /Confirming/ })).toBeDisabled();
  });

  test("the mascot bounces when the person confirms the payment", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "I have paid" }));

    const mascot = await screen.findByAltText("Bintje hugs a heart");
    expect(mascot).toHaveClass("motion-safe:animate-mascot-bounce");
  });

  test("the mascot stays still when the page opens on an order already paid", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje hugs a heart");
    expect(mascot).not.toHaveClass("motion-safe:animate-mascot-bounce");
  });

  test("a Paid sticker pops onto the order summary when the person confirms the payment", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    fireEvent.click(await screen.findByRole("button", { name: "I have paid" }));
    expect(screen.queryByText("Paid")).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "I have paid" }));

    expect(await screen.findByText("Paid")).toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("the Paid sticker shows without animation when the page opens on an order already paid", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: paidCommand },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText("Paid")).not.toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("the payment request says how much to pay, to whom and on which account", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "Grace Hopper" },
    });

    render(<ConfirmationPage userId="ada" />);

    const request = await screen.findByText(/Scan this QR code/);
    expect(request).toHaveTextContent(
      "to pay €3.10 to Grace Hopper into this account: BE68539007547034"
    );
    expect(screen.getByText("Only click after you have made the payment")).toBeInTheDocument();
  });

  test("a beneficiary name that looks like a tag is shown as typed", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "<bold>Grace</bold> & co" },
    });

    render(<ConfirmationPage userId="ada" />);

    const request = await screen.findByText(/Scan this QR code/);
    expect(request).toHaveTextContent("to <bold>Grace</bold> & co into this account");
  });

  test("in French, the payment request says how much to pay, to whom and on which account", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, beneficiary_name: "Grace Hopper" },
    });

    renderIn("fr", <ConfirmationPage userId="ada" />);

    const request = await screen.findByText(/Scannez ce QR Code/);
    expect(request).toHaveTextContent(
      "Scannez ce QR Code avec votre application bancaire pour payer 3,10 € à Grace Hopper sur le compte suivant : BE68539007547034"
    );
  });

  test("the owner's page is yellow down to the bottom, around the session details too", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    const sessionTitle = await screen.findByRole("heading", { name: SESSION_HEADING });
    const page = screen.getByTestId("confirmation-page");
    expect(page).toHaveClass("-mt-6", "pt-6", "flex-1", "bg-page");
    expect(page).toContainElement(sessionTitle);
  });

  test("on the owner's page, the session section is wider than the top of the page", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    const sessionTitle = await screen.findByRole("heading", { name: SESSION_HEADING });
    const sessionSection = screen.getByTestId("session-section");
    expect(sessionSection).toHaveClass("mx-auto", "max-w-6xl", "px-edge");
    expect(sessionSection).toContainElement(sessionTitle);
    expect(sessionSection).not.toContainElement(screen.getByRole("heading", { level: 1 }));
  });

  test("on the owner's page, the link back to the menu starts on the left edge of the session section", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: SESSION_HEADING });
    // Same width, margin and centering as the section: both left edges match.
    expect(screen.getByTestId("back-to-menu")).toHaveClass("mx-auto", "w-full", "max-w-6xl", "px-edge", "text-left");
    expect(screen.getByTestId("back-to-menu")).toContainElement(screen.getByRole("link", { name: "Back to the menu" }));
  });

  test("on a participant's page, the link back to the menu starts on the left edge of the column", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("link", { name: "Back to the menu" });
    expect(screen.getByTestId("back-to-menu")).toHaveClass("mx-auto", "w-full", "max-w-xl", "px-edge", "text-left");
  });

  test("when the owner confirms, the mascot bounces into carrying the order and the title says it is placed", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    expect(await screen.findByAltText("Bintje hugs a heart")).toBeInTheDocument();

    await confirmTheGroupOrder();

    const mascot = await screen.findByAltText("Bintje is carrying the order in a bag");
    expect(mascot).toHaveAttribute("src", "/mascot/carrying.svg");
    expect(mascot).toHaveClass("motion-safe:animate-mascot-bounce");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Order placed!");
    expect(screen.getByText("All that is left is to go and pick it up.")).toBeInTheDocument();
  });

  test("an owner who opens a session already ordered sees no instructions and no link back to the menu", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: SESSION_HEADING });
    expect(screen.queryByRole("heading", { name: "Instructions for the administrator" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Back to the menu" })).not.toBeInTheDocument();
  });

  test("an owner who opens a session already ordered sees the order carried, without the bounce", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...ownerSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    const mascot = await screen.findByAltText("Bintje is carrying the order in a bag");
    expect(mascot).not.toHaveClass("motion-safe:animate-mascot-bounce");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Order placed!");
    expect(screen.getByText("All that is left is to go and pick it up.")).toBeInTheDocument();
  });

  test("the owner of a closed session is told to order on Fritzy, and sees no instructions and no link back to the menu", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Orders closed");
    expect(screen.getByText("Place the order on Fritzy, then confirm it at the bottom of the page.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje hugs a heart")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Instructions for the administrator" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Back to the menu" })).not.toBeInTheDocument();
  });

  test("the top of the page turns to closed when the owner closes the orders", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });
    (closeSession as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: CLOSE_ORDERS_BUTTON }));

    expect(await screen.findByRole("heading", { name: "Orders closed" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Instructions for the administrator" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Back to the menu" })).not.toBeInTheDocument();
  });

  test("the top of the page turns back to open when the owner reopens the orders", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });
    (reopenSession as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: REOPEN_ORDERS_BUTTON }));

    expect(await screen.findByRole("heading", { name: "Order added!" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Instructions for the administrator" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the menu" })).toBeInTheDocument();
    expect(screen.getByAltText("Bintje hugs a heart")).toBeInTheDocument();
  });

  test("the top of the owner's page follows a closing made on another device", async () => {
    vi.useFakeTimers();
    (getSession as Mock).mockResolvedValue({ session: ownerSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: CLOSE_ORDERS_BUTTON });
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });

    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Orders closed");
    vi.useRealTimers();
  });

  test("the top of the owner's page follows a confirmation made on another device, without the bounce", async () => {
    vi.useFakeTimers();
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: CONFIRM_GROUP_ORDER_BUTTON });
    (getSession as Mock).mockResolvedValue({ session: { ...closedOwnerSession, is_ordered: true } });

    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Order placed!");
    expect(screen.getByAltText("Bintje is carrying the order in a bag")).not.toHaveClass(
      "motion-safe:animate-mascot-bounce"
    );
    vi.useRealTimers();
  });

  test("a failed confirmation leaves the mascot and the title as they were", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as Mock).mockRejectedValue(new Error("Error setting session as ordered"));
    render(<ConfirmationPage userId="ada" />);

    await confirmTheGroupOrder();

    await screen.findByRole("alert");
    expect(screen.getByAltText("Bintje hugs a heart")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Orders closed");
  });

  test("a participant who paid reads that the orders are closed and that the owner places the order", async () => {
    const paidCommand = { ...sessionNotOrderedYet.user_command, has_refund: true };
    (getSession as Mock).mockResolvedValue({ session: { ...closedSession, user_command: paidCommand } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order paid!" })).toBeInTheDocument();
    expect(screen.getByText("Orders are closed. Grace Hopper is placing the order.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje hugs a heart")).toHaveAttribute("src", "/mascot/hug.svg");
  });

  test("a participant who did not mark their order as paid reads that it is too late, with no way to pay", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedSession });

    render(<ConfirmationPage userId="ada" />);

    expect(
      await screen.findByRole("heading", { name: "Too late, orders are closed" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your order is not paid, so it will not be included. If you already sent the money, tell Grace Hopper right away."
      )
    ).toBeInTheDocument();
    expect(screen.getByAltText("Bintje is crying, the fries have gone soggy")).toHaveAttribute("src", "/mascot/sad.svg");
    expect(screen.queryByAltText("SEPA QR code")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "I have paid" })).not.toBeInTheDocument();
  });

  test("an unpaid participant of a closed session gets no link back to the menu", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Too late, orders are closed" });
    expect(screen.queryByRole("link", { name: "Back to the menu" })).not.toBeInTheDocument();
  });

  test("in a closed session the company pays for, a participant reads the same texts as a participant who paid", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...closedSession, is_paid_by_company: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order paid!" })).toBeInTheDocument();
    expect(screen.getByText("Orders are closed. Grace Hopper is placing the order.")).toBeInTheDocument();
    expect(screen.getByAltText("Bintje hugs a heart")).toBeInTheDocument();
  });

  test("an owner without a name is named by their email in a closed session", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...closedSession, owner_name: null } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByText(/tell owner@example.com right away/)).toBeInTheDocument();
  });

  test("a participant waiting on the page sees the session closing", async () => {
    vi.useFakeTimers();
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByAltText("SEPA QR code");

    (getSession as Mock).mockResolvedValue({ session: closedSession });
    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByRole("heading", { name: "Too late, orders are closed" })).toBeInTheDocument();
    expect(screen.queryByAltText("SEPA QR code")).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test("a participant waiting on the page can pay again once the session reopens", async () => {
    vi.useFakeTimers();
    (getSession as Mock).mockResolvedValue({ session: closedSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Too late, orders are closed" });

    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(await screen.findByAltText("SEPA QR code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "I have paid" })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test("a click on 'I have paid' refused because the session is closed shows at once that it is too late", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockRejectedValue(new SessionClosedError());
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    expect(
      await screen.findByRole("heading", { name: "Too late, orders are closed" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "I have paid" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a click on 'I have paid' that fails for any reason other than a closed session shows a red banner under the button", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockRejectedValue(new Error("Error marking the order as paid"));
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("The payment could not be recorded. Try again.");
    const payButton = screen.getByRole("button", { name: "I have paid" });
    expect(payButton.compareDocumentPosition(banner)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("the red banner of a failed click on 'I have paid' leaves at the next try", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockRejectedValue(new Error("Error marking the order as paid"));
    render(<ConfirmationPage userId="ada" />);
    await confirmThePayment();
    await screen.findByRole("alert");

    (setOrderIsPaid as Mock).mockReturnValue(new Promise(() => {}));
    await confirmThePayment();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("an order left out says to ask the owner for the money back", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...closedSession, is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "Order not included" })).toBeInTheDocument();
    expect(
      screen.getByText(/If you already sent the money, ask Grace Hopper to pay you back\./)
    ).toBeInTheDocument();
  });

  test("a participant with no cart in a closed session is sent to the too late page", async () => {
    const emptyCommand = { ...sessionNotOrderedYet.user_command, items: [] };
    (getSession as Mock).mockResolvedValue({ session: { ...closedSession, user_command: emptyCommand } });

    render(<ConfirmationPage userId="ada" />);

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  test("an owner with no cart in a closed session stays on the page and can reopen the orders", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as Mock).mockResolvedValue({
      session: { ...closedOwnerSession, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: REOPEN_ORDERS_BUTTON })).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("an owner with no cart in an ordered session stays on the page with the session details", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as Mock).mockResolvedValue({
      session: { ...ownerSession, is_ordered: true, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("region", { name: TOTAL_SUMMARY_REGION })).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test("a person who never joined an ordered session is sent to the too late page", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, is_ordered: true, user_command: null },
    });

    render(<ConfirmationPage userId="ada" />);

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/too-late", { replace: true })
    );
  });

  test("an unpaid order from before pay-first can still be paid once its closed session is ordered", async () => {
    (getSession as Mock).mockResolvedValue({
      session: { ...closedSession, created_at: "2026-12-18T11:00:00+00:00", is_ordered: true },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByAltText("SEPA QR code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "I have paid" })).toBeInTheDocument();
  });

  test("an owner who orders nothing reads that their session is open", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    (getSession as Mock).mockResolvedValue({
      session: { ...ownerSession, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Your session is open");
    expect(screen.getByText("You are the administrator of this session.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Order added!" })).not.toBeInTheDocument();
  });

  test("while the session is open, an owner with an order reads that their order is added", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Order added!");
    expect(
      screen.getByText(
        "Perfect! You are now the administrator of this session. Your order has been added."
      )
    ).toBeInTheDocument();
  });

  test("an owner who orders nothing closes the session and confirms the group order", async () => {
    const emptyCommand = { ...ownerSession.user_command, items: [] };
    const paidParticipantCommand = { ...ownerSession.user_command, user_id: "grace", user_name: "Grace Hopper", has_refund: true };
    (getSession as Mock).mockResolvedValue({
      session: { ...ownerSession, user_command: emptyCommand, users_command: [emptyCommand, paidParticipantCommand] },
    });
    (closeSession as Mock).mockResolvedValue({});
    (setSessionIsOrdered as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    fireEvent.click(await screen.findByRole("button", { name: CLOSE_ORDERS_BUTTON }));
    await confirmTheGroupOrder();

    expect(await screen.findByRole("heading", { name: "Order placed!" })).toBeInTheDocument();
    expect(closeSession).toHaveBeenCalledWith("OPEN01");
    expect(setSessionIsOrdered).toHaveBeenCalledWith("OPEN01");
  });

  test("a person who has paid can play while the group order is not placed yet", async () => {
    (getSession as Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON })).toBeInTheDocument();
  });

  test("a person who has paid can play once the group order is placed", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON })).toBeInTheDocument();
  });

  test("a person who has just paid gets the game at once", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });
    (setOrderIsPaid as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);

    await confirmThePayment();

    expect(await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON })).toBeInTheDocument();
  });

  test("a person who still has to pay has no game", async () => {
    (getSession as Mock).mockResolvedValue({ session: sessionNotOrderedYet });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("button", { name: "I have paid" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("the owner, who has nothing to pay, can play once their order is sent", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON })).toBeInTheDocument();
  });

  test("on the owner's page, the game comes below the session section", async () => {
    (getSession as Mock).mockResolvedValue({ session: ownerSession });

    render(<ConfirmationPage userId="ada" />);
    const button = await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON });

    const sessionSection = screen.getByTestId("session-section");
    expect(sessionSection.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("a person in a session paid by the company can play once their order is sent", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_paid_by_company: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByRole("button", { name: PLAY_WHILE_WAITING_BUTTON })).toBeInTheDocument();
  });

  test("the owner without an order of their own has no game", async () => {
    const emptyCommand = { ...sessionNotOrderedYet.user_command, items: [] };
    (getSession as Mock).mockResolvedValue({
      session: { ...sessionNotOrderedYet, user_command: emptyCommand, users_command: [emptyCommand] },
    });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Your session is open" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a phone has no game", async () => {
    givenScreen({ hasFinePointer: false, width: 375 });
    (getSession as Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order paid!" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a touch tablet has no game, even with a wide screen", async () => {
    givenScreen({ hasFinePointer: false, width: 1440 });
    (getSession as Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order paid!" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a narrow window has no game, even with a mouse", async () => {
    givenScreen({ hasFinePointer: true, width: 800 });
    (getSession as Mock).mockResolvedValue({ session: paidSession });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order paid!" });
    expect(gameButton()).not.toBeInTheDocument();
  });

  test("a rain of fries falls when the owner confirms the group order", async () => {
    (getSession as Mock).mockResolvedValue({ session: closedOwnerSession });
    (setSessionIsOrdered as Mock).mockResolvedValue({});
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("button", { name: CONFIRM_GROUP_ORDER_BUTTON });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();

    await confirmTheGroupOrder();

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a participant gets the rain when their open page learns that the order is placed", async () => {
    vi.useFakeTimers();
    (getSession as Mock).mockResolvedValue({ session: paidSession });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Order paid!" });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    await act(async () => {
      vi.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(screen.getByTestId("fry-rain")).toBeInTheDocument();
    vi.useRealTimers();
  });

  test("a participant gets the rain when they open the page of a placed order", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a participant left out of the group order gets no rain", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...sessionNotOrderedYet, is_ordered: true } });

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order not included" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
  });

  test("the rain does not fall again when the page is opened a second time", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    const view = render(<ConfirmationPage userId="ada" />);
    await screen.findByTestId("fry-rain");
    view.unmount();

    render(<ConfirmationPage userId="ada" />);

    await screen.findByRole("heading", { name: "Order confirmed!" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
  });

  test("the rain of one session does not take away the rain of another one", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    mockSessionCode = "LAST01";
    const { unmount: leaveLastSessionPage } = render(<ConfirmationPage userId="ada" />);
    await screen.findByTestId("fry-rain");
    leaveLastSessionPage();
    mockSessionCode = "OPEN01";

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("a person who shares the browser with another one still gets their own rain", async () => {
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    const { unmount: leaveGracePage } = render(<ConfirmationPage userId="grace" />);
    await screen.findByTestId("fry-rain");
    leaveGracePage();

    render(<ConfirmationPage userId="ada" />);

    expect(await screen.findByTestId("fry-rain")).toBeInTheDocument();
  });

  test("the rain of a page in a hidden tab waits until the person looks at it", async () => {
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    (getSession as Mock).mockResolvedValue({ session: { ...paidSession, is_ordered: true } });
    render(<ConfirmationPage userId="ada" />);
    await screen.findByRole("heading", { name: "Order confirmed!" });
    await letEffectsRun();
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();

    visibility.mockReturnValue("visible");
    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByTestId("fry-rain")).toBeInTheDocument();
    visibility.mockRestore();
  });
});
