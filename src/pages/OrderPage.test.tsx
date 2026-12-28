import { fireEvent, render, screen, within } from "@testing-library/react";
import { OrderPage } from "./OrderPage";
import { getMenu } from "../api/menu";
import { getRestaurant } from "../api/restaurant";
import { getSession } from "../api/sessions";
import { MenuItemOptionT, MenuItemT } from "../types/menu";

jest.mock("../api/menu");
jest.mock("../api/orders");
jest.mock("../api/restaurant");
jest.mock("../api/sessions");

// Jest (Create React App) ne sait pas charger react-router-dom v7 : on le remplace ici.
jest.mock(
  "react-router-dom",
  () => ({
    useParams: () => ({ sessionCode: "OPEN01" }),
    useNavigate: () => () => {},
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
}

const menuItem = ({ id, name, price, discountedPrice = 0, category, image = "", options = [], hidden = false, active = true }: TestMenuItem): MenuItemT => ({
  id,
  name: { fr: name },
  price: { regular: price, discounted: discountedPrice },
  category,
  image,
  options,
  hidden,
  active,
  category_sort: "1",
  description: {},
  sort: "1",
});

// Une promesse jamais tenue : la réponse n'arrive pas pendant le test.
const noAnswer = () => new Promise<never>(() => {});

describe("OrderPage", () => {
  beforeEach(() => {
    (getRestaurant as jest.Mock).mockImplementation(noAnswer);
    (getSession as jest.Mock).mockResolvedValue({ session: { user_command: null, users_command: [] } });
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

  test("when the menu cannot load, the page says it is unavailable", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    (getMenu as jest.Mock).mockRejectedValue(new Error("Impossible de charger le menu"));

    render(<OrderPage user={{ id: "ada" }} />);

    const block = await screen.findByTestId("menu-unavailable");
    expect(block).toHaveTextContent("Menu indisponible");
    expect(block).toHaveTextContent("Le menu n'a pas pu être chargé.");
    expect(block).toHaveClass("bg-block", "border-line", "border-ink", "shadow-hard");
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
});
