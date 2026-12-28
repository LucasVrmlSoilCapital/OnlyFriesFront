import { act, render, screen, within } from "@testing-library/react";
import { SessionDetailsPage } from "./SessionDetailsPage";
import { getSession } from "../api/sessions";

jest.mock("../api/sessions");

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
  }),
  { virtual: true }
);

interface TestOrder {
  userId: string;
  hasPaid: boolean;
  fritzyItemId: string;
}

const POLLING_INTERVAL_MS = 5000;

const orderOf = ({ userId, hasPaid, fritzyItemId }: TestOrder) => ({
  user_id: userId,
  user_email: `${userId}@example.com`,
  user_name: userId,
  has_refund: hasPaid,
  items: [
    { id: 1, uuid_fritzy: fritzyItemId, name: fritzyItemId, price: 3, number: 1, comment: "", price_total: 3, extras: [] },
  ],
});

const sessionWith = (orders: ReturnType<typeof orderOf>[]) => ({
  session: { code: "OPEN01", is_ordered: false, users_command: orders },
});

const itemIdsInFritzyLink = () => {
  const link = screen.getByRole("link", { name: /Commander sur Fritzy/ }) as HTMLAnchorElement;
  const prefill = new URL(link.href).searchParams.get("prefill") as string;
  const cart = JSON.parse(atob(prefill));

  return cart.value[0].items.map((item: { id: string }) => item.id);
};

const participantLines = () =>
  within(screen.getByRole("region", { name: "Statut des participants" }))
    .getAllByRole("listitem")
    .map((line) => line.textContent);

describe("SessionDetailsPage", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
  });

  test("the Fritzy link and the total cover the paid orders and the owner's own order", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: /Commander sur Fritzy/ });
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries"]);
    expect(screen.getByText("6.00€")).toBeInTheDocument();
    expect(screen.getByText("2 commandes")).toBeInTheDocument();
    expect(screen.getByText("+ 0.10€ de frais de service Fritzy collectés")).toBeInTheDocument();
  });

  test("an order paid while the owner watches is added to the Fritzy link", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );
    render(<SessionDetailsPage userId="owner" />);
    await screen.findByRole("link", { name: /Commander sur Fritzy/ });

    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "bob", hasPaid: true, fritzyItemId: "bob-fries" }),
      ])
    );
    await act(async () => {
      jest.advanceTimersByTime(POLLING_INTERVAL_MS);
    });

    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "bob-fries"]);
    jest.useRealTimers();
  });

  test("the participants are one list, each with one badge: paid, not paid, or no order", async () => {
    const emptyOrder = { ...orderOf({ userId: "cleo", hasPaid: false, fritzyItemId: "cleo-fries" }), items: [] };
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
        emptyOrder,
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("region", { name: "Statut des participants" });
    expect(participantLines()).toEqual(["ownerA commandé", "adaPayé", "bobPas payé", "cleoPas de commande"]);
  });

  test("each badge of a participant has the color of its status", async () => {
    const emptyOrder = { ...orderOf({ userId: "cleo", hasPaid: false, fritzyItemId: "cleo-fries" }), items: [] };
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
        emptyOrder,
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    const list = within(await screen.findByRole("region", { name: "Statut des participants" }));
    expect(list.getByText("Payé")).toHaveClass("bg-ok");
    expect(list.getByText("Pas payé")).toHaveClass("bg-alert");
    expect(list.getByText("A commandé")).toHaveClass("bg-block");
    expect(list.getByText("Pas de commande")).toHaveClass("bg-block");
  });

  test("when the company pays, the Fritzy link contains every order and the owner sees no payment status or fee", async () => {
    const { session } = sessionWith([
      orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
      orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
      orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
    ]);
    (getSession as jest.Mock).mockResolvedValue({ session: { ...session, is_paid_by_company: true } });

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: /Commander sur Fritzy/ });
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries", "bob-fries"]);
    expect(participantLines()).toEqual(["ownerA commandé", "adaA commandé", "bobA commandé"]);
    expect(screen.queryByText(/frais de service/i)).not.toBeInTheDocument();
  });

  test("a participant sees only their own order", async () => {
    const ownOrder = orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" });

    (getSession as jest.Mock).mockResolvedValue({
      session: { code: "OPEN01", is_ordered: false, user_command: ownOrder, users_command: [] },
    });

    render(<SessionDetailsPage userId="ada" />);

    expect(await screen.findByRole("heading", { name: "ada" })).toBeInTheDocument();
    expect(screen.getByText("1 commande")).toBeInTheDocument();
  });

  test("a participant with an empty cart sees no order", async () => {
    const emptyOrder = { ...orderOf({ userId: "ada", hasPaid: false, fritzyItemId: "ada-fries" }), items: [] };

    (getSession as jest.Mock).mockResolvedValue({
      session: { code: "OPEN01", is_ordered: false, user_command: emptyOrder, users_command: [] },
    });

    render(<SessionDetailsPage userId="ada" />);

    expect(await screen.findByText("Aucune commande pour le moment")).toBeInTheDocument();
  });

  test("a participant who joined without ordering has no order shown, only their line in the list", async () => {
    const emptyOrder = { ...orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }), items: [] };

    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }), emptyOrder])
    );

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("region", { name: "Statut des participants" });
    expect(participantLines()).toEqual(["ownerA commandé", "bobPas de commande"]);
    expect(screen.queryByRole("heading", { name: "bob" })).not.toBeInTheDocument();
  });

  test("a session from before pay-first counts every order, paid or not", async () => {
    const { session } = sessionWith([
      orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
      orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
      orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
    ]);
    (getSession as jest.Mock).mockResolvedValue({
      session: { ...session, created_at: "2026-12-18T11:00:00+00:00", is_ordered: true },
    });

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByText("3 commandes")).toBeInTheDocument();
    expect(screen.getByText("9.00€")).toBeInTheDocument();
    expect(screen.getByText("+ 0.20€ de frais de service Fritzy collectés")).toBeInTheDocument();
    expect(participantLines()).toContain("bobPas payé");
  });
});
