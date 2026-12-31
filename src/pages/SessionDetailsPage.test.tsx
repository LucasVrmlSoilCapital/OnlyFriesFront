import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { SessionDetailsPage } from "./SessionDetailsPage";
import { getMenu } from "../api/menu";
import { getRestaurant } from "../api/restaurant";
import { closeSession, getSession, reopenSession, setSessionIsOrdered } from "../api/sessions";
import { UnreadableMenuError } from "../api/unreadableMenuError";
import { UserCommand } from "../types/session";
import { drawnLayersOf, pictureOf } from "../components/design/testPictureLayers";

jest.mock("../api/menu");
jest.mock("../api/restaurant");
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

const orderOf = ({ userId, hasPaid, fritzyItemId }: TestOrder): UserCommand => ({
  user_id: userId,
  user_email: `${userId}@example.com`,
  user_name: userId,
  has_refund: hasPaid,
  items: [
    { id: 1, uuid_fritzy: fritzyItemId, name: fritzyItemId, price: 3, number: 1, comment: "", price_total: 3, extras: [] },
  ],
});

const sessionWith = (orders: UserCommand[]) => ({
  session: { code: "OPEN01", is_ordered: false, users_command: orders },
});

const closedSessionWith = (orders: UserCommand[]) => ({
  session: { ...sessionWith(orders).session, is_closed: true },
});

const fritzyLinkUrl = () => {
  const link = screen.getByRole("link", { name: /Commander sur Fritzy/ }) as HTMLAnchorElement;

  return new URL(link.href);
};

const cartInFritzyLink = () => {
  const prefill = fritzyLinkUrl().searchParams.get("prefill") as string;

  return JSON.parse(atob(prefill)).value[0];
};

const itemIdsInFritzyLink = () => cartInFritzyLink().items.map((item: { id: string }) => item.id);

const participantLines = () =>
  within(screen.getByRole("region", { name: "Statut des participants" }))
    .getAllByRole("listitem")
    .map((line) => line.textContent);

// Les classes et les signes de l'ancien style : dégradés, couleurs hors des tokens, emojis.
const OLD_STYLE_PATTERN = /gradient|text-brand|(bg|text|border)-(cream|primary|warm|secondary|neutral|success|error|warning)-|\p{Extended_Pictographic}/u;

const confirmButtonName = "Confirmer que la commande est passée";

const confirmedMessage = "Commande confirmée ! Les participants le voient sur leur page.";

const confirmationFailureMessage = "La confirmation n'a pas pu être enregistrée. Réessayez.";

const clickCloseButton = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Clôturer les commandes" }));

const clickReopenButton = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Rouvrir les commandes" }));

const findConfirmButton = () => screen.findByRole("button", { name: confirmButtonName });

const helpLinkName = "Première commande sur Fritzy ?";

const openFritzySetupHelp = async () => {
  fireEvent.click(await screen.findByRole("button", { name: helpLinkName }));

  return screen.getByRole("dialog");
};

const helpSteps = (help: HTMLElement) => within(help).getAllByRole("listitem");

const findReceipts = () => screen.findAllByRole("region", { name: /^(Votre commande|Commande)$/ });

describe("SessionDetailsPage", () => {
  beforeEach(() => {
    (getMenu as jest.Mock).mockResolvedValue([]);
    // Une promesse jamais tenue : le nom de la friterie ne s'affiche pas.
    (getRestaurant as jest.Mock).mockReturnValue(new Promise(() => {}));
  });

  test("in an open session the owner can close the orders, and sees no Fritzy link and no confirmation yet", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByRole("button", { name: "Clôturer les commandes" })).toBeEnabled();
    expect(screen.queryByRole("link", { name: "Commander sur Fritzy" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: confirmButtonName })).not.toBeInTheDocument();
  });

  test("after the closing the owner gets the Fritzy link of the paid orders and their own, the confirmation and the reopening", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );
    (closeSession as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    await clickCloseButton();

    expect(await screen.findByRole("link", { name: "Commander sur Fritzy" })).toBeInTheDocument();
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries"]);
    expect(screen.getByRole("button", { name: confirmButtonName })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Rouvrir les commandes" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Clôturer les commandes" })).not.toBeInTheDocument();
    expect(closeSession).toHaveBeenCalledWith("OPEN01");
  });

  test("reopening hides the Fritzy link and the confirmation, and offers the closing again", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (reopenSession as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    await clickReopenButton();

    expect(await screen.findByRole("button", { name: "Clôturer les commandes" })).toBeEnabled();
    expect(screen.queryByRole("link", { name: "Commander sur Fritzy" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: confirmButtonName })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rouvrir les commandes" })).not.toBeInTheDocument();
    expect(reopenSession).toHaveBeenCalledWith("OPEN01");
  });

  test("the Fritzy link and the total cover the paid orders and the owner's own order", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: /Commander sur Fritzy/ });
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries"]);
    expect(screen.getByText("6,00 €")).toBeInTheDocument();
    expect(screen.getByText("2 commandes")).toBeInTheDocument();
    expect(screen.getByText("+ 0,10 € de frais de service Fritzy collectés")).toBeInTheDocument();
  });

  test("a session of another friterie loads the menu of that friterie, and its Fritzy link orders from that friterie", async () => {
    const closed = closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })]);
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closed.session, friterie_id: "moustache-id" } });

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: "Commander sur Fritzy" });
    expect(getMenu).toHaveBeenCalledWith("moustache-id");
    expect(fritzyLinkUrl().searchParams.get("id")).toBe("moustache-id");
    expect(cartInFritzyLink().id).toBe("moustache-id");
  });

  test("a session with no friterie, as those created before the choice, uses the usual one", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: "Commander sur Fritzy" });
    expect(getMenu).toHaveBeenCalledWith("b5ce1d14-b4b4-493c-846b-eaab8a464240");
    expect(fritzyLinkUrl().searchParams.get("id")).toBe("b5ce1d14-b4b4-493c-846b-eaab8a464240");
    expect(cartInFritzyLink().id).toBe("b5ce1d14-b4b4-493c-846b-eaab8a464240");
  });

  test("the page names the friterie of the session", async () => {
    const closed = closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })]);
    (getSession as jest.Mock).mockResolvedValue({ session: { ...closed.session, friterie_id: "moustache-id" } });
    (getRestaurant as jest.Mock).mockResolvedValue({
      name: { fr: "Chez Moustache" },
      days: [],
      off_times: [],
      isOnVacation: false,
      isTemporarilyClosed: false,
    });

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByText("Friterie : Chez Moustache")).toBeInTheDocument();
    expect(getRestaurant).toHaveBeenCalledWith("moustache-id");
  });

  test("an order paid while the owner watches is added to the Fritzy link", async () => {
    jest.useFakeTimers();
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );
    render(<SessionDetailsPage userId="owner" />);
    await screen.findByRole("link", { name: /Commander sur Fritzy/ });

    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([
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

  test("the owner of a closed session opens the help for a first order on Fritzy, then closes it", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();
    fireEvent.click(within(help).getByRole("button", { name: "Fermer" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("a participant never sees the help for a first order on Fritzy", async () => {
    const ownOrder = orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" });
    (getSession as jest.Mock).mockResolvedValue({
      session: { code: "OPEN01", is_ordered: false, is_closed: true, user_command: ownOrder, users_command: [] },
    });

    render(<SessionDetailsPage userId="ada" />);

    await screen.findByRole("link", { name: "Commander sur Fritzy" });
    expect(screen.queryByRole("button", { name: helpLinkName })).not.toBeInTheDocument();
  });

  test("the help says why the install is needed, and that it is done once on a computer", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();

    expect(
      within(help).getByText(
        "Pour que le panier Fritzy se remplisse tout seul avec la commande, faites ces étapes une seule fois, sur un ordinateur."
      )
    ).toBeInTheDocument();
  });

  test("the first step of the help installs Tampermonkey, with a link for Chrome and one for Firefox", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();

    const [installTampermonkey] = helpSteps(help);
    expect(installTampermonkey).toHaveTextContent(
      "Installez Tampermonkey : ouvrez le lien de votre navigateur, cliquez sur « Ajouter à Google Chrome » ou « Ajouter à Firefox », puis confirmez dans la fenêtre qui s'affiche."
    );
    const chromeLink = within(installTampermonkey).getByRole("link", { name: "Tampermonkey pour Chrome" });
    expect(chromeLink).toHaveAttribute(
      "href",
      "https://chromewebstore.google.com/detail/dhdgffkkebhmkfjojejmpbldmpobfkfo"
    );
    expect(chromeLink).toHaveAttribute("target", "_blank");
    const firefoxLink = within(installTampermonkey).getByRole("link", { name: "Tampermonkey pour Firefox" });
    expect(firefoxLink).toHaveAttribute("href", "https://addons.mozilla.org/fr/firefox/addon/tampermonkey/");
    expect(firefoxLink).toHaveAttribute("target", "_blank");
  });

  test("the second step of the help allows user scripts, on Chrome only", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();

    expect(helpSteps(help)[1]).toHaveTextContent(
      "Sur Chrome seulement (avec Firefox, passez à l'étape 3) : cliquez sur la pièce de puzzle en haut à droite, faites un clic droit sur Tampermonkey, choisissez « Gérer l'extension », puis activez « Autoriser les scripts utilisateur »."
    );
  });

  test("the third step of the help installs the script from a link opened in a new tab", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();

    expect(helpSteps(help)).toHaveLength(3);
    const installScript = helpSteps(help)[2];
    expect(installScript).toHaveTextContent(
      "Ouvrez le lien ci-dessous, puis cliquez sur « Installer » dans l'onglet qui s'ouvre."
    );
    const scriptLink = within(installScript).getByRole("link", { name: "Installer le script Fritzy" });
    expect(scriptLink).toHaveAttribute("href", "/fritzy-prefill.user.js");
    expect(scriptLink).toHaveAttribute("target", "_blank");
  });

  test("no quotation mark of the help can stand alone at the end or the start of a line", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    render(<SessionDetailsPage userId="owner" />);

    const help = await openFritzySetupHelp();

    // Seule une espace insécable empêche la coupure : toHaveTextContent la confondrait avec une espace simple.
    expect(help.textContent).toContain("«\u00a0Autoriser les scripts utilisateur\u00a0»");
    expect(help.textContent).not.toMatch(/« | »/);
  });

  test("the participants are one list, each with one badge: paid, not paid, no order, or nothing to pay for the owner", async () => {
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
    expect(participantLines()).toEqual(["ownerRien à payer", "adaPayé", "bobPas payé", "cleoPas de commande"]);
  });

  test("each person of the list shows their own picture, the plain head when they chose nothing", async () => {
    const ownerOrder = orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" });
    const adaOrder = orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" });
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        { ...ownerOrder, user_accessory_ids: [] },
        { ...adaOrder, user_accessory_ids: ["crown", "red-background"] },
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    const list = await screen.findByRole("region", { name: "Statut des participants" });
    const [owner, ada] = within(list).getAllByRole("listitem");
    expect(drawnLayersOf(owner)).toEqual(["layer-head"]);
    expect(drawnLayersOf(ada)).toEqual(["layer-red-background", "layer-head", "layer-crown"]);
  });

  test("the pictures of the list are 40px", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const participantsBlock = await screen.findByRole("region", { name: "Statut des participants" });
    expect(pictureOf(within(participantsBlock).getByRole("listitem"))).toHaveClass("h-10", "w-10");
  });

  test("each badge of a participant has the style of its status", async () => {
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

    const participantsBlock = within(await screen.findByRole("region", { name: "Statut des participants" }));
    expect(participantsBlock.getByText("Payé")).toHaveClass("bg-ok");
    expect(participantsBlock.getByText("Pas payé")).toHaveClass("bg-alert");
    expect(participantsBlock.getByText("Rien à payer")).toHaveClass("bg-block");
    expect(participantsBlock.getByText("Pas de commande")).toHaveClass("border-dashed");
    expect(participantsBlock.getByText("Pas de commande")).not.toHaveClass("bg-block");
  });

  test("an owner without an order has the badge \"Pas de commande\", not \"Rien à payer\"", async () => {
    const emptyOrder = { ...orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }), items: [] };
    (getSession as jest.Mock).mockResolvedValue(sessionWith([emptyOrder]));

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("region", { name: "Statut des participants" });
    expect(participantLines()).toEqual(["ownerPas de commande"]);
  });

  test("the owner's receipt is titled \"Votre commande\", a participant's receipt \"Commande\"", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    const [ownerReceipt, adaReceipt] = await screen.findAllByTestId("session-order");
    expect(within(ownerReceipt).getByRole("heading", { name: "Votre commande" })).toBeInTheDocument();
    expect(within(adaReceipt).getByRole("heading", { name: "Commande" })).toBeInTheDocument();
  });

  test("when the company pays, the Fritzy link contains every order and the owner sees no payment status or fee", async () => {
    const { session } = closedSessionWith([
      orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
      orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
      orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
    ]);
    (getSession as jest.Mock).mockResolvedValue({ session: { ...session, is_paid_by_company: true } });

    render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: /Commander sur Fritzy/ });
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries", "bob-fries"]);
    expect(participantLines()).toEqual(["ownerA commandé", "adaA commandé", "bobA commandé"]);
    const participantsBlock = within(screen.getByRole("region", { name: "Statut des participants" }));
    expect(participantsBlock.getAllByText("A commandé")[0]).toHaveClass("bg-block");
    expect(screen.queryByText(/frais de service/i)).not.toBeInTheDocument();
  });

  test("a participant sees only their own order", async () => {
    const ownOrder = orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" });

    (getSession as jest.Mock).mockResolvedValue({
      session: { code: "OPEN01", is_ordered: false, user_command: ownOrder, users_command: [] },
    });

    render(<SessionDetailsPage userId="ada" />);

    const receipts = await findReceipts();
    expect(receipts).toHaveLength(1);
    expect(receipts[0]).toHaveTextContent("ada");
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
    expect(participantLines()).toEqual(["ownerRien à payer", "bobPas de commande"]);
    expect(await findReceipts()).toHaveLength(1);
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
    expect(screen.getByText("9,00 €")).toBeInTheDocument();
    expect(screen.getByText("+ 0,20 € de frais de service Fritzy collectés")).toBeInTheDocument();
    expect(participantLines()).toContain("bobPas payé");
  });

  test("each order is a receipt with the person's name, its lines with options and comment, the fee and the total", async () => {
    const chickenBurger = {
      id: 2,
      uuid_fritzy: "burger",
      name: "Chicken burger",
      price: 4,
      number: 2,
      comment: "Bien cuit",
      price_total: 9,
      extras: [
        { group_uuid: "extras", group_name: { fr: "Suppléments" }, option_uuid: "extras", selection_id: 2, choice_name: { fr: "Fromage" }, qty: 1, price_unit: 0.5, price_total: 1 },
      ],
    };
    const adaOrder = { ...orderOf({ userId: "ada", hasPaid: false, fritzyItemId: "ada-fries" }), items: [chickenBurger] };
    (getSession as jest.Mock).mockResolvedValue(sessionWith([adaOrder]));

    render(<SessionDetailsPage userId="owner" />);

    const [receipt] = await findReceipts();
    expect(receipt).toHaveTextContent("ada");
    const line = within(receipt).getByRole("listitem");
    expect(line).toHaveTextContent("2×Chicken burger");
    expect(within(line).getByText("Fromage (Suppléments) +1,00 €")).toBeInTheDocument();
    expect(within(line).getByText("Note : Bien cuit")).toBeInTheDocument();
    expect(within(receipt).getByTestId("receipt-fee")).toHaveTextContent("0,10 €");
    expect(within(receipt).getByTestId("receipt-total")).toHaveTextContent("9,10 €");
  });

  test("the owner's order has no service fee, and a person without a name is shown by email", async () => {
    const ownOrder = { ...orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }), user_name: null };
    (getSession as jest.Mock).mockResolvedValue(sessionWith([ownOrder]));

    render(<SessionDetailsPage userId="owner" />);

    const [receipt] = await findReceipts();
    expect(receipt).toHaveTextContent("owner@example.com");
    expect(within(receipt).queryByTestId("receipt-fee")).not.toBeInTheDocument();
    expect(within(receipt).getByTestId("receipt-total")).toHaveTextContent("3,00 €");
  });

  test("only a paid order carries the Payé sticker", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );

    render(<SessionDetailsPage userId="owner" />);

    const [adaReceipt, bobReceipt] = await screen.findAllByTestId("session-order");
    expect(within(adaReceipt).getByText("Payé")).not.toHaveClass("motion-safe:animate-sticker-pop");
    expect(within(bobReceipt).queryByText("Payé")).not.toBeInTheDocument();
  });

  test("the Fritzy link is the main action of the total block and opens in a new tab", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const totalBlock = within(await screen.findByRole("region", { name: "Résumé total" }));
    const link = totalBlock.getByRole("link", { name: "Commander sur Fritzy" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("bg-action");
    expect(totalBlock.getByRole("button", { name: confirmButtonName })).toHaveClass("bg-block");
  });

  test("closing the orders is a main button, reopening them a secondary one", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (closeSession as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);
    expect(await screen.findByRole("button", { name: "Clôturer les commandes" })).toHaveClass("bg-action");

    await clickCloseButton();

    expect(await screen.findByRole("button", { name: "Rouvrir les commandes" })).toHaveClass("bg-block");
  });

  test("the order cannot be confirmed while the session has no order", async () => {
    const emptyOrder = { ...orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }), items: [] };
    (getSession as jest.Mock).mockResolvedValue(closedSessionWith([emptyOrder]));

    render(<SessionDetailsPage userId="owner" />);

    expect(await findConfirmButton()).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Commander sur Fritzy" })).not.toBeInTheDocument();
  });

  test("while the confirmation is being sent, the button says so and cannot be clicked again", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    expect(screen.getByRole("button", { name: /Confirmation en cours/ })).toBeDisabled();
    expect(setSessionIsOrdered).toHaveBeenCalledWith("OPEN01");
  });

  test("while the closing is being sent, its button cannot be clicked again", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (closeSession as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);

    await clickCloseButton();

    expect(screen.getByRole("button", { name: /Clôturer les commandes/ })).toBeDisabled();
  });

  test("while the reopening is being sent, its button cannot be clicked again", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (reopenSession as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);

    await clickReopenButton();

    expect(screen.getByRole("button", { name: /Rouvrir les commandes/ })).toBeDisabled();
  });

  test("after the confirmation the total block says the participants see it, and no longer offers to confirm or reopen", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    const totalBlock = within(screen.getByRole("region", { name: "Résumé total" }));
    expect(await totalBlock.findByText(confirmedMessage)).toBeInTheDocument();
    expect(totalBlock.queryByRole("button", { name: confirmButtonName })).not.toBeInTheDocument();
    expect(totalBlock.queryByRole("button", { name: "Rouvrir les commandes" })).not.toBeInTheDocument();
  });

  test("after the confirmation the owner keeps the Fritzy link with the same cart, under the message", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
        orderOf({ userId: "bob", hasPaid: false, fritzyItemId: "bob-fries" }),
      ])
    );
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    const confirmationParagraph = await screen.findByText(confirmedMessage);
    const fritzyLink = screen.getByRole("link", { name: "Commander sur Fritzy" });
    expect(itemIdsInFritzyLink()).toEqual(["owner-fries", "ada-fries"]);
    expect(confirmationParagraph.compareDocumentPosition(fritzyLink)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("after the confirmation the owner still has the help for a first order on Fritzy", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    await screen.findByText(confirmedMessage);
    expect(screen.getByRole("button", { name: helpLinkName })).toBeInTheDocument();
  });

  test("a session ordered without a closing offers neither the closing nor the reopening", async () => {
    const { session } = sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })]);
    (getSession as jest.Mock).mockResolvedValue({ session: { ...session, is_closed: false, is_ordered: true } });

    render(<SessionDetailsPage userId="owner" />);

    const totalBlock = within(await screen.findByRole("region", { name: "Résumé total" }));
    expect(totalBlock.queryByRole("button")).not.toBeInTheDocument();
  });

  test("a failed confirmation shows a red banner under the button and keeps the rest of the page", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockRejectedValue(new Error("Error setting session as ordered"));
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent(confirmationFailureMessage);
    const button = screen.getByRole("button", { name: confirmButtonName });
    expect(button.compareDocumentPosition(banner)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(button).toBeEnabled();
    expect(screen.getByRole("link", { name: "Commander sur Fritzy" })).toBeInTheDocument();
    expect(await findReceipts()).toHaveLength(1);
  });

  test("the banner of a failed confirmation leaves at the next try", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockRejectedValueOnce(new Error("Error setting session as ordered"));
    (setSessionIsOrdered as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);
    fireEvent.click(await findConfirmButton());
    await screen.findByRole("alert");

    fireEvent.click(screen.getByRole("button", { name: confirmButtonName }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("a failed closing shows a red banner in the total block and leaves the session open", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (closeSession as jest.Mock).mockRejectedValue(new Error("Error closing session"));
    render(<SessionDetailsPage userId="owner" />);

    await clickCloseButton();

    const totalBlock = within(screen.getByRole("region", { name: "Résumé total" }));
    const banner = await totalBlock.findByRole("alert");
    expect(banner).toHaveTextContent("La clôture n'a pas pu être enregistrée. Réessayez.");
    expect(totalBlock.getByRole("button", { name: "Clôturer les commandes" })).toBeEnabled();
    expect(totalBlock.queryByRole("link", { name: "Commander sur Fritzy" })).not.toBeInTheDocument();
  });

  test("a failed reopening shows a red banner in the total block and leaves the session closed", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (reopenSession as jest.Mock).mockRejectedValue(new Error("Error reopening session"));
    render(<SessionDetailsPage userId="owner" />);

    await clickReopenButton();

    const totalBlock = within(screen.getByRole("region", { name: "Résumé total" }));
    const banner = await totalBlock.findByRole("alert");
    expect(banner).toHaveTextContent("La réouverture n'a pas pu être enregistrée. Réessayez.");
    expect(totalBlock.getByRole("button", { name: "Rouvrir les commandes" })).toBeEnabled();
    expect(totalBlock.getByRole("link", { name: "Commander sur Fritzy" })).toBeInTheDocument();
  });

  test("the banner of a failed closing leaves at the next try", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (closeSession as jest.Mock).mockRejectedValueOnce(new Error("Error closing session"));
    (closeSession as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);
    await clickCloseButton();
    await screen.findByRole("alert");

    await clickCloseButton();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("the banner of a failed reopening leaves at the next try", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (reopenSession as jest.Mock).mockRejectedValueOnce(new Error("Error reopening session"));
    (reopenSession as jest.Mock).mockReturnValue(new Promise(() => {}));
    render(<SessionDetailsPage userId="owner" />);
    await clickReopenButton();
    await screen.findByRole("alert");

    await clickReopenButton();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("on a phone the total block comes first, then the participants and the orders, under the title La session", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const title = await screen.findByRole("heading", { level: 2, name: "La session" });
    const totalBlock = screen.getByRole("region", { name: "Résumé total" });
    const participantsBlock = screen.getByRole("region", { name: "Statut des participants" });
    const [receipt] = await findReceipts();
    expect(title.compareDocumentPosition(totalBlock)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(totalBlock.compareDocumentPosition(participantsBlock)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(participantsBlock.compareDocumentPosition(receipt)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("on desktop the orders are on the left, and the right column keeps the same width whatever it holds", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByTestId("session-blocks")).toHaveClass("lg:order-last");
    expect(screen.getByTestId("session-columns")).toHaveClass("lg:grid-cols-[minmax(0,1fr)_26rem]");
  });

  test("the receipts fill as many columns as fit, without stretching a lone one, and align at the top", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const receiptGrid = await screen.findByTestId("session-receipts");
    expect(receiptGrid).toHaveClass("grid", "items-start", "grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))]");
  });

  test("on desktop the outline of the first receipt lines up with the blocks and the edges of the section", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const receiptGrid = await screen.findByTestId("session-receipts");
    expect(receiptGrid).toHaveClass("lg:pt-[2px]", "lg:pl-[2px]");
    expect(screen.getByTestId("session-columns")).toHaveClass("lg:pr-[3px]");
  });

  test("from tablet width up the rows of receipts are far enough apart for the Payé sticker", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByTestId("session-receipts")).toHaveClass("sm:gap-y-[28px]");
  });

  test("the session details show nothing of the old style", async () => {
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([
        orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" }),
        orderOf({ userId: "ada", hasPaid: true, fritzyItemId: "ada-fries" }),
      ])
    );

    const { container } = render(<SessionDetailsPage userId="owner" />);

    await screen.findByRole("link", { name: "Commander sur Fritzy" });
    expect(container.innerHTML).not.toMatch(OLD_STYLE_PATTERN);
  });

  test("the fries jump while the session details load", () => {
    (getSession as jest.Mock).mockReturnValue(new Promise(() => {}));

    render(<SessionDetailsPage userId="owner" />);

    expect(screen.getAllByTestId("fry")).toHaveLength(3);
    expect(screen.queryByText(/Chargement des données/)).not.toBeInTheDocument();
  });

  test("details that cannot be loaded show a red banner that asks to reload the page", async () => {
    (getSession as jest.Mock).mockRejectedValue(new Error("Error fetching session"));

    render(<SessionDetailsPage userId="owner" />);

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("La session n'a pas pu être chargée. Rechargez la page.");
    expect(screen.queryByText("Error fetching session")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Résumé total" })).not.toBeInTheDocument();
  });

  test("when the call to Fritzy fails, a closed session shows a banner in place of the Fritzy button and keeps the rest", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    const totalBlock = within(await screen.findByRole("region", { name: "Résumé total" }));
    expect(totalBlock.getByRole("alert")).toHaveTextContent(
      "Fritzy ne répond pas : le lien de commande manque. Rechargez la page dans quelques minutes."
    );
    expect(totalBlock.queryByRole("link", { name: "Commander sur Fritzy" })).not.toBeInTheDocument();
    expect(totalBlock.getByText("3,00 €")).toBeInTheDocument();
    expect(totalBlock.getByRole("button", { name: confirmButtonName })).toBeEnabled();
    expect(totalBlock.getByRole("button", { name: "Rouvrir les commandes" })).toBeEnabled();
    expect(participantLines()).toEqual(["ownerRien à payer"]);
    expect(await findReceipts()).toHaveLength(1);
  });

  test("when the menu cannot be read, the banner of a closed session says Fritzy changed it and to tell Max", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new UnreadableMenuError());
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Fritzy a changé son menu : le lien de commande ne peut pas être créé. Prévenez Max."
    );
  });

  test("a failed menu shows no banner while the orders are open", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));
    (getSession as jest.Mock).mockResolvedValue(
      sessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );

    render(<SessionDetailsPage userId="owner" />);

    expect(await screen.findByRole("button", { name: "Clôturer les commandes" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("after the confirmation a failed menu keeps the same red banner", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));
    (getSession as jest.Mock).mockResolvedValue(
      closedSessionWith([orderOf({ userId: "owner", hasPaid: false, fritzyItemId: "owner-fries" })])
    );
    (setSessionIsOrdered as jest.Mock).mockResolvedValue({});
    render(<SessionDetailsPage userId="owner" />);

    fireEvent.click(await findConfirmButton());

    await screen.findByText(confirmedMessage);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Fritzy ne répond pas : le lien de commande manque. Rechargez la page dans quelques minutes."
    );
  });
});
