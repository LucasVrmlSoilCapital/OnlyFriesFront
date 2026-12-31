import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrderPage } from "./OrderPage";
import { getMenu } from "../api/menu";
import { getRestaurant } from "../api/restaurant";
import { getSession } from "../api/sessions";
import { getLastOrder, setItems } from "../api/orders";
import { SessionClosedError } from "../api/sessionClosedError";
import { UnreadableMenuError } from "../api/unreadableMenuError";
import { MenuItemOptionT, MenuItemT } from "../types/menu";
import { PastItem } from "../types/session";

jest.mock("../api/menu");
jest.mock("../api/orders");
jest.mock("../api/restaurant");
jest.mock("../api/sessions");

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
const mockNavigate = jest.fn();
jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) => (
      <a href={to} className={className}>
        {children}
      </a>
    ),
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

const friesCategory = { id: "fries", name: { fr: "Frites" }, shorten: false };

const saucesCategory = { id: "sauces", name: { fr: "Sauces" }, shorten: false };

const sauceOption = {
  id: "sauce",
  restaurant: "friterie",
  name: { fr: "Sauce" },
  type: 1,
  options: [{ id: 7, name: { fr: "Andalouse" }, price: {}, active: true }],
  active: true,
  sort: 1,
  max: 1,
  required: false,
  shorten: false,
};

// Groupe obligatoire, deux choix au plus. Il propose un choix gratuit, deux payants et un inactif.
const extrasOption = {
  id: "extras",
  restaurant: "friterie",
  name: { fr: "Suppléments" },
  description: { fr: "Dans le pain" },
  type: 1,
  options: [
    { id: 1, name: { fr: "Salade" }, price: {}, active: true },
    { id: 2, name: { fr: "Fromage" }, price: { regular: "0.50" }, active: true },
    { id: 3, name: { fr: "Bacon" }, price: { regular: "2" }, active: true },
    { id: 4, name: { fr: "Ananas" }, price: {}, active: false },
  ],
  active: true,
  sort: 2,
  max: 2,
  required: true,
  shorten: false,
};

interface TestMenuItem {
  id: string;
  name: string;
  price: number;
  discountedPrice?: number;
  category: typeof friesCategory;
  image?: string;
  options?: MenuItemOptionT[];
  hidden?: boolean;
  active?: boolean;
  description?: string;
}

const menuItem = ({ id, name, price, discountedPrice = 0, category, image = "", options = [], hidden = false, active = true, description = "" }: TestMenuItem): MenuItemT => ({
  id,
  name: { fr: name },
  price: { regular: price, discounted: discountedPrice },
  category,
  image,
  options,
  hidden,
  active,
  category_sort: "1",
  description: { fr: description },
  sort: "1",
});

// Une promesse jamais tenue : la réponse n'arrive pas pendant le test.
const noAnswer = () => new Promise<never>(() => {});

const LAST_ORDER_BUTTON = "Comme la dernière fois";

// Un article de la dernière commande, tel que le serveur le rend
const pastItem = (menuItemId: string, name: string, { number = 1, extras = [] as PastItem["extras"] } = {}): PastItem => ({
  uuid_fritzy: menuItemId,
  name,
  number,
  extras,
});

const pastChoice = (groupId: string, choiceId: number, choiceName: string) => ({
  group_uuid: groupId,
  selection_id: choiceId,
  choice_name: { fr: choiceName },
});

// Attend que la page ait reçu la dernière commande : avant cela, l'absence du bouton ne prouve rien
const waitForLastOrder = async () => {
  await waitFor(() => expect(getLastOrder).toHaveBeenCalled());
  await act(() => (getLastOrder as jest.Mock).mock.results[0].value);
};

describe("OrderPage", () => {
  beforeEach(() => {
    (getRestaurant as jest.Mock).mockImplementation(noAnswer);
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: null, users_command: [] } });
    (getLastOrder as jest.Mock).mockResolvedValue([]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("while the menu loads, the page shows the loading spinner", () => {
    (getMenu as jest.Mock).mockImplementation(noAnswer);

    render(<OrderPage user={{ id: "ada" }} />);

    // Le panier a aussi son indicateur : on cherche celui du menu.
    const menuLoading = screen.getByTestId("menu-loading");
    expect(within(menuLoading).getByRole("status", { name: "Chargement" })).toBeInTheDocument();
    expect(within(menuLoading).getByText("Chargement du menu...")).toBeInTheDocument();
  });

  test("when the call to Fritzy fails, the page says the menu is unavailable", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));

    render(<OrderPage user={{ id: "ada" }} />);

    const block = await screen.findByTestId("menu-unavailable");
    expect(block).toHaveTextContent("Menu indisponible");
    expect(block).toHaveTextContent("Fritzy ne répond pas. Rechargez la page dans quelques minutes.");
    expect(block).toHaveClass("bg-block", "border-line", "border-ink", "shadow-hard");
  });

  test("when the menu cannot be read, the page says Fritzy changed it and to tell Max", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new UnreadableMenuError());

    render(<OrderPage user={{ id: "ada" }} />);

    const block = await screen.findByTestId("menu-unavailable");
    expect(block).toHaveTextContent("Menu illisible");
    expect(block).toHaveTextContent("Fritzy a changé son menu et OnlyFries ne sait plus le lire. Prévenez Max.");
  });

  test("when the menu cannot load, the cart stops loading", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));

    render(<OrderPage user={{ id: "ada" }} />);

    await screen.findByTestId("menu-unavailable");
    expect(screen.getByRole("region", { name: "Mon panier" })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Chargement" })).not.toBeInTheDocument();
  });

  test("each active, visible item of the menu is a tile with its picture, name and price", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, discountedPrice: 2.5, category: friesCategory, image: "cornet.png" });
    const hiddenItem = menuItem({ id: "secret", name: "Frite secrète", price: 1, category: friesCategory, hidden: true });
    const inactiveItem = menuItem({ id: "old", name: "Ancien ravier", price: 2, category: friesCategory, active: false });
    (getMenu as jest.Mock).mockResolvedValue([cornet, hiddenItem, inactiveItem]);

    render(<OrderPage user={{ id: "ada" }} />);

    const tile = await screen.findByRole("article", { name: "Grand cornet" });
    expect(tile).toHaveTextContent("3,30 €");
    expect(within(tile).getByTestId("tile-picture")).toHaveAttribute(
      "src",
      "https://assets.fritzy.be/cornet.png?quality=70&width=240&resize=contain&v=2"
    );
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  test("the tile of an item with options shows no line of options", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);

    render(<OrderPage user={{ id: "ada" }} />);

    const tile = await screen.findByRole("article", { name: "Chicken burger" });
    expect(tile).toHaveTextContent(/^Chicken burger4,00 €\+$/);
  });

  test("Ajouter adds an item without options to the cart", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Grand cornet" }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(await within(cart).findByRole("listitem")).toHaveTextContent("Grand cornet");
  });

  test("Ajouter opens the options window for an item with options", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    expect(screen.getByText("Andalouse")).toBeInTheDocument();
    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).queryByRole("listitem")).not.toBeInTheDocument();
  });

  test("the options window is a dialog with the name and description of the item and its groups of options", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", description: "Poulet pané", price: 4, category: friesCategory, options: [sauceOption, extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    const dialog = screen.getByRole("dialog", { name: "Chicken burger" });
    expect(dialog).toHaveTextContent("Poulet pané");
    const sauces = within(dialog).getByRole("group", { name: "Sauce" });
    expect(within(sauces).getByRole("checkbox", { name: "Andalouse" })).not.toBeChecked();
    const extras = within(dialog).getByRole("group", { name: "Suppléments *" });
    expect(extras).toHaveTextContent("Dans le pain");
    expect(extras).toHaveTextContent("Maximum 2 choix");
    expect(within(extras).getByRole("checkbox", { name: /^Fromage \+0,50\s€$/ })).toBeInTheDocument();
    expect(within(extras).queryByRole("checkbox", { name: /Ananas/ })).not.toBeInTheDocument();
  });

  test("the options window starts with a quantity of 1 and the price of the item as its total", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("status", { name: "Quantité" })).toHaveTextContent("1");
    expect(within(dialog).getByTestId("options-total")).toHaveTextContent("Total4,00 €");
  });

  test("the total of the options window follows the chosen options and the quantity", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Fromage/ }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Bacon/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Augmenter la quantité" }));

    // (4 + 0,50 + 2) × 2
    expect(within(dialog).getByTestId("options-total")).toHaveTextContent("Total13,00 €");

    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Bacon/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Diminuer la quantité" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Diminuer la quantité" }));

    expect(within(dialog).getByRole("status", { name: "Quantité" })).toHaveTextContent("1");
    expect(within(dialog).getByTestId("options-total")).toHaveTextContent("Total4,50 €");
  });

  test("Ajouter is disabled until each required group has a choice", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption, extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    const dialog = screen.getByRole("dialog");
    const addButton = within(dialog).getByRole("button", { name: "Ajouter" });

    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Andalouse" }));
    expect(addButton).toBeDisabled();

    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Salade" }));

    expect(addButton).toBeEnabled();
  });

  test("a group at its maximum disables the choices not taken, until a chosen one is removed", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    const dialog = screen.getByRole("dialog");

    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Salade" }));
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Fromage/ }));

    expect(within(dialog).getByRole("checkbox", { name: /Bacon/ })).toBeDisabled();
    expect(within(dialog).getByRole("checkbox", { name: /Fromage/ })).toBeEnabled();

    fireEvent.click(within(dialog).getByRole("checkbox", { name: "Salade" }));

    expect(within(dialog).getByRole("checkbox", { name: /Bacon/ })).toBeEnabled();
  });

  test("Ajouter adds one cart line per unit with the chosen options and closes the options window", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /Fromage/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Augmenter la quantité" }));

    fireEvent.click(within(dialog).getByRole("button", { name: "Ajouter" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const cart = screen.getByRole("region", { name: "Mon panier" });
    const [firstLine, secondLine, ...otherLines] = within(cart).getAllByRole("listitem");
    expect(firstLine).toHaveTextContent("1×Chicken burgerFromage4,50 €");
    expect(secondLine).toHaveTextContent("1×Chicken burgerFromage4,50 €");
    expect(otherLines).toHaveLength(0);
  });

  test("Annuler adds nothing, and the next opening starts with no choice and a quantity of 1", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Fromage/ }));
    fireEvent.click(screen.getByRole("button", { name: "Augmenter la quantité" }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).queryByRole("listitem")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ajouter Chicken burger" }));

    expect(screen.getByRole("checkbox", { name: /Fromage/ })).not.toBeChecked();
    expect(screen.getByRole("status", { name: "Quantité" })).toHaveTextContent("1");
  });

  test("Escape closes the options window without adding", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).queryByRole("listitem")).not.toBeInTheDocument();
  });

  test("a click on the dimmed page closes the options window without adding", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    userEvent.click(screen.getByTestId("modal-backdrop"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).queryByRole("listitem")).not.toBeInTheDocument();
  });

  test("a choice of the options window has the ink outline on keyboard focus", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));

    expect(screen.getByRole("checkbox", { name: "Andalouse" })).toHaveClass("focus-visible:outline-ink");
  });

  test("an item with no picture keeps the placeholder of the tile", async () => {
    const water = menuItem({ id: "water", name: "Eau plate", price: 2, category: friesCategory, image: "" });
    (getMenu as jest.Mock).mockResolvedValue([water]);

    render(<OrderPage user={{ id: "ada" }} />);

    const tile = await screen.findByRole("article", { name: "Eau plate" });
    expect(within(tile).getByTestId("tile-no-picture")).toBeInTheDocument();
  });

  test("the page has the page background", () => {
    (getMenu as jest.Mock).mockImplementation(noAnswer);

    render(<OrderPage user={{ id: "ada" }} />);

    expect(screen.getByTestId("order-page")).toHaveClass("bg-page", "flex-1");
  });

  test("Tout shows every item in groups, one heading per category", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    const andalouse = menuItem({ id: "andalouse", name: "Andalouse", price: 0.9, category: saucesCategory });
    const ravier = menuItem({ id: "ravier", name: "Petit ravier", price: 2.9, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet, andalouse, ravier]);

    render(<OrderPage user={{ id: "ada" }} />);

    const friesGroup = await screen.findByRole("region", { name: "Frites" });
    expect(within(friesGroup).getByRole("heading", { name: "Frites" })).toBeInTheDocument();
    expect(within(friesGroup).getAllByRole("article").map((tile) => tile.getAttribute("aria-label"))).toEqual([
      "Grand cornet",
      "Petit ravier",
    ]);
    const saucesGroup = screen.getByRole("region", { name: "Sauces" });
    expect(within(saucesGroup).getByRole("heading", { name: "Sauces" })).toBeInTheDocument();
    expect(within(saucesGroup).getByRole("article", { name: "Andalouse" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tout", pressed: true })).toBeInTheDocument();
  });

  test("a chip shows only the group of its category", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    const andalouse = menuItem({ id: "andalouse", name: "Andalouse", price: 0.9, category: saucesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet, andalouse]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Sauces", pressed: false }));

    expect(screen.getByRole("region", { name: "Sauces" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Frites" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Grand cornet" })).not.toBeInTheDocument();
  });

  test("a category with no item to show has no chip and no heading", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    const hiddenSauce = menuItem({ id: "secret", name: "Sauce secrète", price: 1, category: saucesCategory, hidden: true });
    (getMenu as jest.Mock).mockResolvedValue([cornet, hiddenSauce]);

    render(<OrderPage user={{ id: "ada" }} />);

    await screen.findByRole("article", { name: "Grand cornet" });
    expect(screen.queryByRole("button", { name: "Sauces" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sauces" })).not.toBeInTheDocument();
  });

  test("a session of another friterie shows the menu of that friterie", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { friterie_id: "moustache-id", user_command: null, users_command: [] },
    });
    (getMenu as jest.Mock).mockResolvedValue([]);

    render(<OrderPage user={{ id: "ada" }} />);

    await waitFor(() => expect(getMenu).toHaveBeenCalledWith("moustache-id"));
  });

  test("when the session cannot load, the page says so, not that Fritzy does not answer", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getSession as jest.Mock).mockRejectedValue(new Error("Session not found"));

    render(<OrderPage user={{ id: "ada" }} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("La session n'a pas pu être chargée. Rechargez la page.");
    expect(screen.queryByTestId("menu-unavailable")).not.toBeInTheDocument();
    expect(getMenu).not.toHaveBeenCalled();
  });

  test("the page names the friterie of the session and says when that one is closed", async () => {
    (getSession as jest.Mock).mockResolvedValue({
      session: { friterie_id: "moustache-id", user_command: null, users_command: [] },
    });
    (getRestaurant as jest.Mock).mockResolvedValue({
      name: { fr: "Chez Moustache" },
      days: [],
      off_times: [],
      isOnVacation: true,
      isTemporarilyClosed: false,
    });
    (getMenu as jest.Mock).mockImplementation(noAnswer);

    render(<OrderPage user={{ id: "ada" }} />);

    expect(await screen.findByText("Friterie : Chez Moustache")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("La friterie est fermée");
    expect(getRestaurant).toHaveBeenCalledWith("moustache-id");
  });

  test("when the friterie is closed, the banner shows the tag FERMÉ and the reopening message", async () => {
    // Le mardi 5 janvier 2027 à midi : la friterie n'ouvre que le mercredi.
    jest.useFakeTimers().setSystemTime(new Date(2027, 0, 5, 12, 0));
    (getRestaurant as jest.Mock).mockResolvedValue({
      days: [{ id: 3, hours: [{ from: 11.5, until: 13.5 }] }],
      off_times: [],
      isOnVacation: false,
      isTemporarilyClosed: false,
    });
    (getMenu as jest.Mock).mockImplementation(noAnswer);

    render(<OrderPage user={{ id: "ada" }} />);

    const banner = await screen.findByRole("alert");
    expect(within(banner).getByText("FERMÉ")).toHaveClass("bg-alert");
    expect(banner).toHaveTextContent("La friterie est fermée. Elle rouvre mercredi 6 janvier à 11h30.");
  });

  test("an added dish makes its line of the receipt bounce", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Grand cornet" }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).getByRole("listitem")).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("nothing bounces when the page opens with a saved order", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    const savedCornet = { id: 1, uuid_fritzy: "cornet", number: 1, extras: [] };
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: { items: [savedCornet] }, users_command: [] } });

    render(<OrderPage user={{ id: "ada" }} />);

    const cart = await screen.findByRole("region", { name: "Mon panier" });
    expect(within(cart).getByRole("listitem")).not.toHaveClass("motion-safe:animate-cart-bounce");
    expect(screen.getByTestId("cart-bar-summary")).not.toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("a second add during the bounce plays the bounce of the cart bar again", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    render(<OrderPage user={{ id: "ada" }} />);
    const addButton = await screen.findByRole("button", { name: "Ajouter Grand cornet" });
    fireEvent.click(addButton);
    const firstSummary = screen.getByTestId("cart-bar-summary");

    fireEvent.click(addButton);

    // Une animation CSS ne repart que sur un nouvel élément.
    const secondSummary = screen.getByTestId("cart-bar-summary");
    expect(secondSummary).not.toBe(firstSummary);
    expect(secondSummary).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("adding two units from the options window makes both new lines bounce", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [sauceOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Chicken burger" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Augmenter la quantité" }));

    fireEvent.click(within(dialog).getByRole("button", { name: "Ajouter" }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    const [firstLine, secondLine] = within(cart).getAllByRole("listitem");
    expect(firstLine).toHaveClass("motion-safe:animate-cart-bounce");
    expect(secondLine).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("with reduced motion, nothing of the cart moves after an add", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Grand cornet" }));

    // Jest ne lit pas les media queries : une animation sans motion-safe jouerait aussi avec les mouvements réduits.
    const receiptLine = within(screen.getByRole("region", { name: "Mon panier" })).getByRole("listitem");
    const summary = screen.getByTestId("cart-bar-summary");
    const animationsWithReducedMotion = [...Array.from(receiptLine.classList), ...Array.from(summary.classList)].filter(
      (className) => className.startsWith("animate-")
    );
    expect(animationsWithReducedMotion).toEqual([]);
  });

  test("a person whose cart is refused because the session is closed is sent to the payment page", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (setItems as jest.Mock).mockRejectedValue(new SessionClosedError());
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter Grand cornet" }));

    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/session/OPEN01/confirmation", { replace: true })
    );
  });

  test("the owner with an empty cart gets a link to the page where they manage the session", async () => {
    (getMenu as jest.Mock).mockImplementation(async () => []);
    const ownerCommand = { user_id: "ada", items: [] };
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: ownerCommand, users_command: [ownerCommand] } });

    render(<OrderPage user={{ id: "ada" }} />);

    const link = await screen.findByRole("link", { name: "Gérer la session" });
    expect(link).toHaveAttribute("href", "/session/OPEN01/confirmation");
  });

  test("the owner gets the link to manage the session when the menu cannot load", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));
    const ownerCommand = { user_id: "ada", items: [] };
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: ownerCommand, users_command: [ownerCommand] } });

    render(<OrderPage user={{ id: "ada" }} />);

    expect(await screen.findByRole("link", { name: "Gérer la session" })).toBeInTheDocument();
  });

  test("a participant gets no link to manage the session", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    const savedCornet = { id: 1, uuid_fritzy: "cornet", number: 1, extras: [] };
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: { items: [savedCornet] }, users_command: [] } });

    render(<OrderPage user={{ id: "ada" }} />);

    // La ligne du panier montre que la session est chargée : le lien d'un propriétaire serait déjà affiché.
    const cart = await screen.findByRole("region", { name: "Mon panier" });
    await within(cart).findByRole("listitem");
    expect(screen.queryByRole("link", { name: "Gérer la session" })).not.toBeInTheDocument();
  });

  test("the owner with a saved order gets the link to manage the session", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    const savedCornet = { id: 1, uuid_fritzy: "cornet", number: 1, extras: [] };
    const ownerCommand = { user_id: "ada", items: [savedCornet] };
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: ownerCommand, users_command: [ownerCommand] } });

    render(<OrderPage user={{ id: "ada" }} />);

    const cart = await screen.findByRole("region", { name: "Mon panier" });
    await within(cart).findByRole("listitem");
    expect(screen.getByRole("link", { name: "Gérer la session" })).toBeInTheDocument();
  });

  test("a person with a past order and an empty cart gets the button to take it again", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet")]);

    render(<OrderPage user={{ id: "ada" }} />);

    expect(await screen.findByRole("button", { name: LAST_ORDER_BUTTON })).toBeInTheDocument();
    expect(getLastOrder).toHaveBeenCalledWith("OPEN01");
  });

  test("the only button to take the last order is in the empty cart, under its text", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet")]);

    render(<OrderPage user={{ id: "ada" }} />);

    const button = await screen.findByRole("button", { name: LAST_ORDER_BUTTON });
    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(cart).toContainElement(button);
    expect(within(cart).getByText("Votre panier est vide.").compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getAllByRole("button", { name: LAST_ORDER_BUTTON })).toHaveLength(1);
  });

  test("in a filled cart, the list of what was not added is above the lines", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet"), pastItem("poulycroc", "Poulycroc")]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const notAdded = within(screen.getByTestId("cart-panel")).getByTestId("not-added");
    const receipt = screen.getByRole("region", { name: "Mon panier" });
    expect(notAdded.compareDocumentPosition(receipt)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("when nothing could be added, the list of what was not added is in the empty cart, under the cart's text", async () => {
    (getMenu as jest.Mock).mockResolvedValue([]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("poulycroc", "Poulycroc")]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    const notAdded = within(cart).getByTestId("not-added");
    expect(within(cart).getByText("Votre panier est vide.").compareDocumentPosition(notAdded)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("the button fills the cart with the past items and options at today's prices, and sends nothing", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([cornet, burger]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet", { number: 2 }), pastItem("burger", "Chicken burger", { extras: [pastChoice("extras", 2, "Fromage")] })]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    const [cornetLine, burgerLine, ...otherLines] = within(cart).getAllByRole("listitem");
    expect(cornetLine).toHaveTextContent("2×Grand cornet6,60 €");
    expect(burgerLine).toHaveTextContent("1×Chicken burgerFromage4,50 €");
    expect(otherLines).toHaveLength(0);
    expect(setItems).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: LAST_ORDER_BUTTON })).not.toBeInTheDocument();
    expect(screen.queryByTestId("not-added")).not.toBeInTheDocument();
  });

  test("a line filled from the past order can be removed, then the cart is sent as any other", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    const water = menuItem({ id: "water", name: "Eau plate", price: 2, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet, water]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet"), pastItem("water", "Eau plate")]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    fireEvent.click(screen.getByRole("button", { name: "Retirer Eau plate" }));
    fireEvent.click(screen.getByRole("button", { name: "Valider ma commande" }));

    await waitFor(() => expect(setItems).toHaveBeenCalledWith("OPEN01", [expect.objectContaining({ uuid_fritzy: "cornet", price: 3.3 })]));
  });

  test("items and choices gone from the menu are left out of the cart and listed by name", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [{ ...extrasOption, required: false }] });
    const hiddenItem = menuItem({ id: "secret", name: "Frite secrète", price: 1, category: friesCategory, hidden: true });
    const inactiveItem = menuItem({ id: "old", name: "Ancien ravier", price: 2, category: friesCategory, active: false });
    (getMenu as jest.Mock).mockResolvedValue([burger, hiddenItem, inactiveItem]);
    (getLastOrder as jest.Mock).mockResolvedValue([
      pastItem("poulycroc", "Poulycroc"),
      pastItem("secret", "Frite secrète"),
      pastItem("old", "Ancien ravier"),
      // L'ananas n'est plus actif, le cheddar et le groupe des sauces n'existent plus
      pastItem("burger", "Chicken burger", {
        extras: [
          pastChoice("extras", 4, "Ananas"),
          pastChoice("extras", 9, "Cheddar"),
          pastChoice("sauce", 7, "Andalouse"),
          pastChoice("extras", 2, "Fromage"),
        ],
      }),
    ]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).getByRole("listitem")).toHaveTextContent("1×Chicken burgerFromage4,50 €");
    expect(within(screen.getByTestId("not-added")).getAllByRole("listitem").map((line) => line.textContent)).toEqual([
      "Poulycroc",
      "Frite secrète",
      "Ancien ravier",
      "Ananas (Chicken burger)",
      "Cheddar (Chicken burger)",
      "Andalouse (Chicken burger)",
    ]);
  });

  test("an item gone from the menu that was on two lines is listed once", async () => {
    (getMenu as jest.Mock).mockResolvedValue([]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("poulycroc", "Poulycroc"), pastItem("poulycroc", "Poulycroc")]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    expect(within(screen.getByTestId("not-added")).getAllByRole("listitem")).toHaveLength(1);
  });

  test("choices over the maximum of their group today are left out and listed", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [{ ...extrasOption, max: 1 }] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("burger", "Chicken burger", { extras: [pastChoice("extras", 2, "Fromage"), pastChoice("extras", 3, "Bacon")] })]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const cart = screen.getByRole("region", { name: "Mon panier" });
    expect(within(cart).getByRole("listitem")).toHaveTextContent("1×Chicken burgerFromage4,50 €");
    expect(screen.getByTestId("not-added")).toHaveTextContent("Bacon (Chicken burger)");
  });

  test("an item whose required group has no past choice left is not added, and the page says to choose again", async () => {
    const burger = menuItem({ id: "burger", name: "Chicken burger", price: 4, category: friesCategory, options: [extrasOption] });
    (getMenu as jest.Mock).mockResolvedValue([burger]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("burger", "Chicken burger", { extras: [pastChoice("extras", 9, "Cheddar")] })]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    expect(screen.queryByRole("button", { name: /^Retirer/ })).not.toBeInTheDocument();
    expect(screen.getByTestId("not-added")).toHaveTextContent("Chicken burger : choisissez à nouveau « Suppléments »");
  });

  test("the list reads without the spaces Fritzy leaves at the end of its names", async () => {
    const meatGroup = { ...extrasOption, name: { fr: "Option " } };
    const cervelas = menuItem({ id: "cervelas", name: "Cervelas ", price: 2.5, category: friesCategory, options: [meatGroup] });
    (getMenu as jest.Mock).mockResolvedValue([cervelas]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cervelas", "Cervelas ", { extras: [pastChoice("extras", 9, "Tiède ")] })]);
    render(<OrderPage user={{ id: "ada" }} />);

    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    const lines = within(screen.getByTestId("not-added")).getAllByRole("listitem").map((line) => line.textContent);
    expect(lines).toEqual(["Tiède (Cervelas)", "Cervelas : choisissez à nouveau « Option »"]);
  });

  test("an emptied cart gets the button again, and a second take replaces the list of what was not added", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet"), pastItem("poulycroc", "Poulycroc")]);
    render(<OrderPage user={{ id: "ada" }} />);
    fireEvent.click(await screen.findByRole("button", { name: LAST_ORDER_BUTTON }));

    fireEvent.click(screen.getByRole("button", { name: "Retirer Grand cornet" }));
    fireEvent.click(screen.getByRole("button", { name: LAST_ORDER_BUTTON }));

    expect(within(screen.getByTestId("not-added")).getAllByRole("listitem")).toHaveLength(1);
  });

  test("a person with no past order gets no button", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);

    render(<OrderPage user={{ id: "ada" }} />);

    await screen.findByRole("article", { name: "Grand cornet" });
    await waitForLastOrder();
    expect(screen.queryByRole("button", { name: LAST_ORDER_BUTTON })).not.toBeInTheDocument();
  });

  test("a person with a saved cart gets no button", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: { items: [{ id: 1, uuid_fritzy: "cornet", number: 1, extras: [] }] }, users_command: [] } });
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet")]);

    render(<OrderPage user={{ id: "ada" }} />);

    await within(await screen.findByRole("region", { name: "Mon panier" })).findByRole("listitem");
    await waitForLastOrder();
    expect(screen.queryByRole("button", { name: LAST_ORDER_BUTTON })).not.toBeInTheDocument();
  });

  test("a person who has paid in this session never gets the button, even with an empty cart", async () => {
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: { has_refund: true, items: [] }, users_command: [] } });
    (getLastOrder as jest.Mock).mockResolvedValue([pastItem("cornet", "Grand cornet")]);

    render(<OrderPage user={{ id: "ada" }} />);

    await screen.findByRole("article", { name: "Grand cornet" });
    expect(screen.queryByRole("button", { name: LAST_ORDER_BUTTON })).not.toBeInTheDocument();
    expect(getLastOrder).not.toHaveBeenCalled();
  });

  test("when the last order cannot be read, the page works as usual with no button and no error", async () => {
    const logError = jest.spyOn(console, "error").mockImplementation(() => {});
    const cornet = menuItem({ id: "cornet", name: "Grand cornet", price: 3.3, category: friesCategory });
    (getMenu as jest.Mock).mockResolvedValue([cornet]);
    (getLastOrder as jest.Mock).mockRejectedValue(new Error("Function not found"));
    render(<OrderPage user={{ id: "ada" }} />);

    const addButton = await screen.findByRole("button", { name: "Ajouter Grand cornet" });

    await waitFor(() => expect(logError).toHaveBeenCalled());
    // Le panier est encore vide : seul l'échec de la lecture peut cacher le bouton
    expect(screen.queryByRole("button", { name: LAST_ORDER_BUTTON })).not.toBeInTheDocument();

    fireEvent.click(addButton);

    expect(within(screen.getByRole("region", { name: "Mon panier" })).getByRole("listitem")).toHaveTextContent("Grand cornet");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
