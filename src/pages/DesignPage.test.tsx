import { fireEvent, render, screen, within } from "@testing-library/react";
import { drawnLayersOf } from "../components/design/testPictureLayers";
import { ACCESSORY_GROUPS, type AccessoryId } from "../config/accessories";
import { DesignPage } from "./DesignPage";
import { renderIn } from "../testLanguage";

const englishAccessoryNames: Record<AccessoryId, string> = {
  "paper-hat": "Fry cook cap",
  crown: "Crown of the fry king",
  "belgian-flag": "Little Belgian flag",
  "ketchup-splash": "Ketchup squirt",
  "onion-ring-glasses": "Onion rings",
  sunglasses: "Dark glasses",
  "heart-glasses": "Ketchup hearts",
  "diving-mask": "Frying oil diving mask",
  moustache: "Handlebar moustache",
  beard: "Fry cook beard",
  "fry-in-mouth": "Fry in the mouth",
  "bubble-gum": "Chewing gum bubble",
  "yellow-background": "Fry yellow",
  "red-background": "Ketchup red",
  "green-background": "Pickle green",
  "awning-background": "Stall awning",
};

const colorTokens = [
  { name: "page", role: "The page background, fry yellow", hex: "#FFC72C" },
  { name: "ink", role: "Text, outlines and shadows", hex: "#34190A" },
  { name: "block", role: "The background of a block: tile, panel, field, window", hex: "#FFF3D1" },
  { name: "paper", role: "The receipt, the banner, the background of a picture", hex: "#FFFBEF" },
  { name: "action", role: "The only main action of a screen", hex: "#D42E17" },
  { name: "alert", role: "Not paid, closed, error", hex: "#D42E17" },
  { name: "ok", role: "Paid, open, done", hex: "#26793F" },
  { name: "disabled", role: "The background of a disabled control", hex: "#E3D5B0" },
  { name: "disabled-ink", role: "The text of a disabled control", hex: "#6B5B47" },
  { name: "fry", role: "Fries, like Bintje's", hex: "#FFB627" },
];

const spacingTokens = [
  { name: "tight", role: "Between two lines or two small controls of a block", value: "8px" },
  { name: "inside", role: "The inner margin of a block", value: "12px" },
  { name: "between", role: "Between two blocks, and between a title and its content", value: "16px" },
  { name: "edge", role: "Between the content and the edge of the page", value: "24px (16px below 640px wide)" },
  { name: "section", role: "Above a section title, and between the top bar and the page title", value: "40px" },
];

const textSizeTokens = [
  { name: "text-figure", role: "A single number, large, in display", value: "64px, line height 1" },
  { name: "text-title", role: "The page title, in display", value: "32px, line height 1.1" },
  { name: "text-heading", role: "A section title, in display", value: "24px, line height 1.1" },
  { name: "text-body", role: "The default text", value: "16px, line height 1.5" },
  { name: "text-note", role: "A detail under a line: options, role, hint", value: "13px, line height 1.4" },
];

const mascotVersions = [
  { name: "rest", situation: "The logo of the top bar" },
  { name: "welcome", situation: "The start page" },
  { name: "hungry", situation: "Sign-in and the empty cart" },
  { name: "to-pay", situation: "The order sent, to be paid" },
  { name: "hug", situation: "The paid order" },
  { name: "sad", situation: "Too late, or order not included" },
  { name: "asleep", situation: "The closed friterie" },
  { name: "lost", situation: "The page that does not exist" },
  { name: "carrying", situation: "The closed session, for its admin" },
];

const exampleNamesOutsideButtonAnimatedMascotAndReceiptSections = [
  "loading-spinner",
  "fries-loader",
  "field", "field-hint", "field-error", "field-disabled",
  "checkbox", "checkbox-checked",
  "badge-ok", "badge-alert", "badge-neutral", "badge-empty",
  "banner-alert", "banner-neutral",
  "top-bar-session", "top-bar-no-session", "top-bar-copied", "top-bar-account-open",
  "category-chips",
  "text-link",
  "block-shake",
  "message-screen",
  "tile-picture", "tile-no-picture", "tile-options",
  "receipt-paid",
  "modal-confirmation", "modal-message", "modal-options",
];

describe("DesignPage", () => {
  test("in French, the page shows its own texts and the app texts its samples reuse", () => {
    renderIn("fr", <DesignPage />);

    expect(screen.getByRole("heading", { name: "Les styles d'OnlyFries" })).toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "page" })).toHaveTextContent("Le fond de page, jaune frite");
    expect(screen.getByRole("listitem", { name: "edge" })).toHaveTextContent(
      "edge : 24px (16px sous 640px de large). Entre le contenu et le bord de la page."
    );
    expect(screen.getByRole("listitem", { name: "receipt-filled" })).toHaveTextContent("Grand cornet");
    expect(screen.getByRole("listitem", { name: "button-main" })).toHaveTextContent("Créer la session");
  });

  test("each color is listed with its name, role and hex value", () => {
    render(<DesignPage />);

    for (const { name, role, hex } of colorTokens) {
      const colorItem = screen.getByRole("listitem", { name });
      expect(colorItem).toHaveTextContent(name);
      expect(colorItem).toHaveTextContent(role);
      expect(colorItem).toHaveTextContent(hex);
    }
  });

  test("the three fonts are shown with their family and weights", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "display" })).toHaveTextContent("Lilita One 400");
    expect(screen.getByRole("listitem", { name: "body" })).toHaveTextContent("Rubik 400, 500, 700");
    expect(screen.getByRole("listitem", { name: "till" })).toHaveTextContent("IBM Plex Mono 400, 500");
  });

  test("the outline, the two shadows and the two radii are shown under their names", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "border-line" })).toHaveTextContent("border-line");
    expect(screen.getByRole("listitem", { name: "shadow-hard" })).toHaveTextContent("shadow-hard");
    expect(screen.getByRole("listitem", { name: "shadow-hard-sm" })).toHaveTextContent("shadow-hard-sm");
    expect(screen.getByRole("listitem", { name: "rounded-block" })).toHaveTextContent("rounded-block");
    expect(screen.getByRole("listitem", { name: "rounded-sticker" })).toHaveTextContent("rounded-sticker");
  });

  test("the page states which colors take white text and which are never text on the page background", () => {
    render(<DesignPage />);

    expect(screen.getByText("White text on action, alert and ok.")).toBeInTheDocument();
    expect(screen.getByText("Never action or alert as a text colour on page.")).toBeInTheDocument();
  });

  test("the title of the page and the titles of its first sections are shown", () => {
    render(<DesignPage />);

    expect(screen.getByRole("heading", { name: "The OnlyFries styles" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Colours" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Colour rules" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Fonts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Outline, shadows and radii" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Spacing and text sizes" })).toBeInTheDocument();
  });

  test("each font is listed with its role and its samples", () => {
    render(<DesignPage />);

    const displayItem = screen.getByRole("listitem", { name: "display" });
    expect(displayItem).toHaveTextContent("display: Lilita One 400. Titles, prices, buttons.");
    expect(displayItem).toHaveTextContent("A large mitraillette €22.40");
    const bodyItem = screen.getByRole("listitem", { name: "body" });
    expect(bodyItem).toHaveTextContent("body: Rubik 400, 500, 700. Everything else.");
    expect(bodyItem).toHaveTextContent("Your order goes to the friterie once it is paid.");
    expect(bodyItem).toHaveTextContent("Andalouse, no salt, second meat");
    expect(bodyItem).toHaveTextContent("The friterie is closed");
    const tillItem = screen.getByRole("listitem", { name: "till" });
    expect(tillItem).toHaveTextContent("till: IBM Plex Mono 400, 500. The receipt only.");
    expect(tillItem).toHaveTextContent("2× Skewer .... €9.00");
    expect(tillItem).toHaveTextContent("TOTAL €22.40");
  });

  test("each shape is listed with its role", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "border-line" })).toHaveTextContent("The outline of each block");
    expect(screen.getByRole("listitem", { name: "shadow-hard" })).toHaveTextContent("The shadow of a block");
    expect(screen.getByRole("listitem", { name: "shadow-hard-sm" })).toHaveTextContent("The shadow of a small control");
    expect(screen.getByRole("listitem", { name: "rounded-block" })).toHaveTextContent("The rounded corners of a block");
    expect(screen.getByRole("listitem", { name: "rounded-sticker" })).toHaveTextContent("The rounded corners of a price sticker");
  });

  test("each spacing step is listed with its name, role and value", () => {
    render(<DesignPage />);

    for (const { name, role, value } of spacingTokens) {
      const spacingItem = screen.getByRole("listitem", { name });
      expect(spacingItem).toHaveTextContent(name);
      expect(spacingItem).toHaveTextContent(role);
      expect(spacingItem).toHaveTextContent(value);
    }
  });

  test("each text size is listed with its name, role, value and a sample", () => {
    render(<DesignPage />);

    for (const { name, role, value } of textSizeTokens) {
      const textSizeItem = screen.getByRole("listitem", { name });
      expect(textSizeItem).toHaveTextContent(name);
      expect(textSizeItem).toHaveTextContent(role);
      expect(textSizeItem).toHaveTextContent(value);
      expect(textSizeItem).toHaveTextContent("A large mitraillette");
    }
  });

  test("the image of each version of the mascot is described with the name Bintje", () => {
    render(<DesignPage />);

    for (const { name } of mascotVersions) {
      const versionItem = screen.getByRole("listitem", { name: `mascot-${name}` });
      expect(within(versionItem).getByRole("img")).toHaveAccessibleName(`Bintje, ${name} version`);
    }
  });

  test("each version of the mascot is shown with its name and its situation", () => {
    render(<DesignPage />);

    for (const { name, situation } of mascotVersions) {
      const versionItem = screen.getByRole("listitem", { name: `mascot-${name}` });
      expect(versionItem).toHaveTextContent(name);
      expect(versionItem).toHaveTextContent(situation);
      expect(within(versionItem).getByRole("img")).toHaveAttribute("src", `/mascot/${name}.svg`);
    }
  });

  test("the mascot section is titled and says where never to put the mascot", () => {
    render(<DesignPage />);

    expect(screen.getByRole("heading", { name: "Mascot" })).toBeInTheDocument();
    expect(screen.getByText("Never on ink: its outline disappears there.")).toBeInTheDocument();
  });

  test("the profile picture section and its groups are titled", () => {
    render(<DesignPage />);

    expect(screen.getByRole("heading", { name: "Profile picture" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No accessory" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Headwear" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Together" })).toBeInTheDocument();
  });

  test("the plain profile picture is named on its card and on its images", () => {
    render(<DesignPage />);

    const plainItem = screen.getByRole("listitem", { name: "picture-plain" });

    expect(plainItem).toHaveTextContent("The head alone");
    expect(within(plainItem).getAllByRole("img", { name: "Bintje, The head alone" })).toHaveLength(2);
  });

  test("each combination of accessories is shown with its name", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "picture-combination-1" })).toHaveTextContent("The fry cook");
    expect(screen.getByRole("listitem", { name: "picture-combination-2" })).toHaveTextContent("The fry king");
    expect(screen.getByRole("listitem", { name: "picture-combination-3" })).toHaveTextContent("The diver");
    expect(screen.getByRole("listitem", { name: "picture-combination-4" })).toHaveTextContent("The star");
  });

  test("each state of the button is shown with its name", () => {
    render(<DesignPage />);

    const buttonStates = [
      { name: "button-main", state: "Main, normal", isDisabled: false, isBusy: false, colorClass: "bg-action" },
      { name: "button-main-disabled", state: "Main, disabled", isDisabled: true, isBusy: false, colorClass: "bg-disabled" },
      { name: "button-main-busy", state: "Main, busy", isDisabled: true, isBusy: true, colorClass: "bg-action" },
      { name: "button-secondary", state: "Secondary, normal", isDisabled: false, isBusy: false, colorClass: "bg-block" },
      { name: "button-secondary-disabled", state: "Secondary, disabled", isDisabled: true, isBusy: false, colorClass: "bg-disabled" },
      { name: "button-secondary-busy", state: "Secondary, busy", isDisabled: true, isBusy: true, colorClass: "bg-block" },
    ];
    for (const { name, state, isDisabled, isBusy, colorClass } of buttonStates) {
      const stateItem = screen.getByRole("listitem", { name });
      expect(stateItem).toHaveTextContent(state);
      const button = within(stateItem).getByRole<HTMLButtonElement>("button");
      expect(button.disabled).toBe(isDisabled);
      expect(button).toHaveClass(colorClass);
      expect(within(stateItem).queryByRole("status", { name: "Loading" }) !== null).toBe(isBusy);
    }
  });

  test("the component lists are titled", () => {
    render(<DesignPage />);

    const titles = [
      "Components", "Button", "Link", "Field", "Checkbox", "Animated mascots", "Badge", "Banner", "Top bar",
      "Categories", "Tile", "Receipt", "Paid receipt", "Modal", "Rain of fries", "Shake", "Message screen",
      "Loading indicator",
    ];
    for (const title of titles) {
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    }
  });

  test("each banner shows its sample sentence", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "banner-alert" })).toHaveTextContent(
      "The friterie is closed. It reopens on Wednesday at 11:30."
    );
    expect(screen.getByRole("listitem", { name: "banner-neutral" })).toHaveTextContent("Orders go to the friterie at 11:30.");
  });

  test("the loader of a whole page says what it is for", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "fries-loader" })).toHaveTextContent("A whole page loading");
  });

  test("the rain of fries says when it falls", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "fry-rain" })).toHaveTextContent("Order confirmed: once, for 3 seconds");
  });

  test("the shaking block says when it shakes", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "block-shake" })).toHaveTextContent("Sign-in refused: the block shakes");
  });

  test("the receipt and a tile show the sample dishes in English", () => {
    render(<DesignPage />);
    const filledItem = screen.getByRole("listitem", { name: "receipt-filled" });
    expect(filledItem).toHaveTextContent("Large cone");
    expect(filledItem).toHaveTextContent("No salt");
    expect(filledItem).toHaveTextContent("Chicken burger");
    expect(filledItem).toHaveTextContent("Algérienne, second meat, cheese");
    expect(filledItem).toHaveTextContent("Chicken drumstick skewer");
    expect(screen.getByRole("listitem", { name: "tile-no-picture" })).toHaveTextContent("Fricadelle");
  });

  test("the options window shows the sample item in English", () => {
    render(<DesignPage />);

    fireEvent.click(screen.getByRole("button", { name: "Open the options" }));

    const dialog = screen.getByRole("dialog", { name: "Mitraillette" });
    expect(dialog).toHaveTextContent("Half a baguette, fries, a meat and a sauce.");
    const sauces = within(dialog).getByRole("group", { name: "Sauce *" });
    expect(within(sauces).getByRole("checkbox", { name: "Andalouse" })).toBeInTheDocument();
    expect(within(sauces).getByRole("checkbox", { name: "Algérienne" })).toBeInTheDocument();
    const extras = within(dialog).getByRole("group", { name: "Extras" });
    expect(within(extras).getByRole("checkbox", { name: "Cheese +€0.50" })).toBeInTheDocument();
    expect(within(extras).getByRole("checkbox", { name: "Bacon +€1.00" })).toBeInTheDocument();
    expect(within(extras).getByRole("checkbox", { name: "Second meat +€2.60" })).toBeInTheDocument();
  });

  test("the samples of the button carry their labels", () => {
    render(<DesignPage />);

    const mainItem = screen.getByRole("listitem", { name: "button-main" });
    const secondaryItem = screen.getByRole("listitem", { name: "button-secondary" });

    expect(within(mainItem).getByRole("button", { name: "Create the session" })).toBeInTheDocument();
    expect(within(secondaryItem).getByRole("button", { name: "Join" })).toBeInTheDocument();
  });

  test("the round button is shown among the states of the button", () => {
    render(<DesignPage />);

    const roundItem = screen.getByRole("listitem", { name: "button-round" });
    expect(roundItem).toHaveTextContent("Round: add an item");
    expect(within(roundItem).getByRole("button", { name: "Add Large cone" })).toHaveClass("rounded-full");
  });

  test("the link drawn as a button is shown among the states of the button", () => {
    render(<DesignPage />);

    const linkItem = screen.getByRole("listitem", { name: "button-link" });

    expect(linkItem).toHaveTextContent("Main, a link to another site");
    expect(within(linkItem).getByRole("link", { name: "Order on Fritzy" })).toHaveClass("bg-action");
  });

  test("each state of the field is shown with its name", () => {
    render(<DesignPage />);

    const normalFieldItem = screen.getByRole("listitem", { name: "field" });
    expect(normalFieldItem).toHaveTextContent("Normal");
    expect(within(normalFieldItem).getByRole("textbox")).toBeEnabled();
    const hintFieldItem = screen.getByRole("listitem", { name: "field-hint" });
    expect(hintFieldItem).toHaveTextContent("With a hint");
    expect(within(hintFieldItem).getByRole("textbox")).toHaveAccessibleDescription(
      "The code you got from the person who created the session."
    );
    const errorFieldItem = screen.getByRole("listitem", { name: "field-error" });
    expect(errorFieldItem).toHaveTextContent("With an error");
    expect(within(errorFieldItem).getByRole("alert")).toHaveTextContent("No session has this code.");
    const disabledFieldItem = screen.getByRole("listitem", { name: "field-disabled" });
    expect(disabledFieldItem).toHaveTextContent("Disabled");
    expect(within(disabledFieldItem).getByRole("textbox")).toBeDisabled();
  });

  test("each kind of badge is shown in its style with its name", () => {
    render(<DesignPage />);

    const badgeKinds = [
      { name: "badge-ok", text: "Has paid", kind: "ok: paid, open", styleClass: "bg-ok" },
      { name: "badge-alert", text: "Has not paid", kind: "alert: not paid, closed", styleClass: "bg-alert" },
      { name: "badge-neutral", text: "Waiting", kind: "neutral: the rest", styleClass: "bg-block" },
      { name: "badge-empty", text: "Nothing yet", kind: "empty: nothing for now", styleClass: "border-dashed" },
    ];
    for (const { name, text, kind, styleClass } of badgeKinds) {
      const kindItem = screen.getByRole("listitem", { name });
      expect(kindItem).toHaveTextContent(kind);
      expect(within(kindItem).getByText(text)).toHaveClass(styleClass);
    }
  });

  test("the loading spinner is shown alone", () => {
    render(<DesignPage />);

    const spinnerItem = screen.getByRole("listitem", { name: "loading-spinner" });
    expect(spinnerItem).toHaveTextContent("Alone");
    expect(within(spinnerItem).getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  test("the top bar is shown with and without a session code", () => {
    render(<DesignPage />);

    const sessionItem = screen.getByRole("listitem", { name: "top-bar-session" });
    expect(sessionItem).toHaveTextContent("With a session code");
    expect(sessionItem).toHaveTextContent("FRITE7");
    expect(within(sessionItem).getByRole("button", { name: "Copy the link of session FRITE7" })).toBeInTheDocument();
    expect(within(sessionItem).queryByText("Copied!")).not.toBeInTheDocument();
    expect(within(sessionItem).getByRole("button", { name: "Camille Dupont" })).toBeInTheDocument();
    const noSessionItem = screen.getByRole("listitem", { name: "top-bar-no-session" });
    expect(noSessionItem).toHaveTextContent("No session code");
    expect(within(noSessionItem).queryByRole("button", { name: /Copy the link/ })).not.toBeInTheDocument();
    expect(within(noSessionItem).getByRole("button", { name: "camille.dupont@example.com" })).toBeInTheDocument();
  });

  test("the top bar is shown after a copy and with the account block open", () => {
    render(<DesignPage />);

    const copiedItem = screen.getByRole("listitem", { name: "top-bar-copied" });
    expect(copiedItem).toHaveTextContent("After a click on the session code");
    expect(within(copiedItem).getByText("Copied!")).toBeInTheDocument();
    const accountItem = screen.getByRole("listitem", { name: "top-bar-account-open" });
    expect(accountItem).toHaveTextContent("The “My account” block, open");
    const block = within(accountItem).getByRole("group", { name: "My account" });
    expect(block).toHaveTextContent("camille.dupont@example.com");
    expect(within(block).getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  test("a button under the top bar replays the copy animation of its session block", async () => {
    render(<DesignPage />);
    const sessionItem = screen.getByRole("listitem", { name: "top-bar-session" });

    fireEvent.click(within(sessionItem).getByRole("button", { name: "Replay the animation" }));

    expect(await within(sessionItem).findByText("Copied!")).toHaveClass("motion-safe:animate-sticker-pop-and-fade");
  });

  test("each kind of banner is shown with its name", () => {
    render(<DesignPage />);

    const alertItem = screen.getByRole("listitem", { name: "banner-alert" });
    expect(alertItem).toHaveTextContent("alert: announced by a screen reader");
    expect(within(alertItem).getByRole("alert")).toHaveTextContent("CLOSED");
    const neutralItem = screen.getByRole("listitem", { name: "banner-neutral" });
    expect(neutralItem).toHaveTextContent("neutral: a piece of information");
    expect(neutralItem).toHaveTextContent("INFO");
    expect(within(neutralItem).queryByRole("alert")).not.toBeInTheDocument();
  });

  test("the category chips are shown with a selected chip and unselected ones", () => {
    render(<DesignPage />);

    const chipsItem = screen.getByRole("listitem", { name: "category-chips" });
    expect(chipsItem).toHaveTextContent("One category chosen");
    expect(within(chipsItem).getByRole("button", { name: "Fries", pressed: true })).toBeInTheDocument();
    expect(within(chipsItem).getByRole("button", { name: "All", pressed: false })).toBeInTheDocument();
    expect(within(chipsItem).getByRole("button", { name: "Snacks", pressed: false })).toBeInTheDocument();
    expect(within(chipsItem).getByRole("button", { name: "Sauces", pressed: false })).toBeInTheDocument();
  });

  test("the tile is shown with a picture, without a picture and with options", () => {
    render(<DesignPage />);

    const pictureItem = screen.getByRole("listitem", { name: "tile-picture" });
    expect(pictureItem).toHaveTextContent("With a picture");
    expect(within(pictureItem).getByTestId("tile-picture")).toHaveAttribute("src", "/food-cornet.webp");
    const noPictureItem = screen.getByRole("listitem", { name: "tile-no-picture" });
    expect(noPictureItem).toHaveTextContent("Without a picture");
    expect(within(noPictureItem).queryByTestId("tile-picture")).not.toBeInTheDocument();
    const optionsItem = screen.getByRole("listitem", { name: "tile-options" });
    expect(optionsItem).toHaveTextContent("With options");
    expect(optionsItem).toHaveTextContent("Your choice of meat and sauce");
  });

  test("the receipt is shown filled and empty", () => {
    render(<DesignPage />);

    const filledItem = screen.getByRole("listitem", { name: "receipt-filled" });
    expect(filledItem).toHaveTextContent("Filled");
    expect(within(filledItem).getAllByRole("listitem")).toHaveLength(3);
    expect(within(filledItem).getByTestId("receipt-total")).toHaveTextContent("€22.40");
    expect(within(filledItem).getByRole("button", { name: "Remove Large cone" })).toBeInTheDocument();
    const emptyItem = screen.getByRole("listitem", { name: "receipt-empty" });
    expect(emptyItem).toHaveTextContent("Empty");
    expect(within(emptyItem).getByTestId("receipt-mascot")).toBeInTheDocument();
  });

  test("the empty receipt is also shown with an action under its text", () => {
    render(<DesignPage />);

    const actionItem = screen.getByRole("listitem", { name: "receipt-empty-action" });
    expect(actionItem).toHaveTextContent("Empty, with an action");
    expect(within(actionItem).getByRole("button", { name: "Same as last time" })).toBeInTheDocument();
  });

  test("a button replays the bounce of a line of the receipt", () => {
    render(<DesignPage />);
    const bounceItem = screen.getByRole("listitem", { name: "receipt-bounce" });
    expect(bounceItem).toHaveTextContent("After an addition: the added line bounces");
    const receipt = within(bounceItem).getByRole("region", { name: "My cart" });
    const [, addedLine] = within(receipt).getAllByRole("listitem");
    expect(addedLine).not.toHaveClass("motion-safe:animate-cart-bounce");

    fireEvent.click(within(bounceItem).getByRole("button", { name: "Replay the bounce" }));

    expect(addedLine).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("a button opens the confirmation, and the page shows which answer the person gave", () => {
    render(<DesignPage />);
    const confirmationItem = screen.getByRole("listitem", { name: "modal-confirmation" });
    expect(confirmationItem).toHaveTextContent("Confirmation: before “I have paid”");

    fireEvent.click(within(confirmationItem).getByRole("button", { name: "Open the confirmation" }));
    const dialog = screen.getByRole("dialog", { name: "Have you paid?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "I have paid" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(confirmationItem).toHaveTextContent("Answer: I have paid");
  });

  test("a button opens the message, and the page shows that the person closed it", () => {
    render(<DesignPage />);
    const messageItem = screen.getByRole("listitem", { name: "modal-message" });
    expect(messageItem).toHaveTextContent("Message: one action to close it");

    fireEvent.click(within(messageItem).getByRole("button", { name: "Open the message" }));
    const dialog = screen.getByRole("dialog", { name: "Session code missing" });
    expect(dialog).toHaveTextContent("Enter a session code.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(messageItem).toHaveTextContent("Answer: Close");
  });

  test("the page shows that the person cancelled the confirmation", () => {
    render(<DesignPage />);
    const confirmationItem = screen.getByRole("listitem", { name: "modal-confirmation" });

    fireEvent.click(within(confirmationItem).getByRole("button", { name: "Open the confirmation" }));
    const dialog = screen.getByRole("dialog", { name: "Have you paid?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(confirmationItem).toHaveTextContent("Answer: Cancel");
  });

  test("a button opens one example of the options window, and Cancel closes it", () => {
    render(<DesignPage />);
    const optionsItem = screen.getByRole("listitem", { name: "modal-options" });
    expect(optionsItem).toHaveTextContent("The options of an item");

    fireEvent.click(within(optionsItem).getByRole("button", { name: "Open the options" }));
    const dialog = screen.getByRole("dialog", { name: "Mitraillette" });
    expect(within(dialog).getByRole("group", { name: "Sauce *" })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("the two mascots of the start page are shown animated", () => {
    render(<DesignPage />);

    const welcomeItem = screen.getByRole("listitem", { name: "mascot-welcome-animated" });
    expect(welcomeItem).toHaveTextContent("Welcome: the arm waves twice");
    expect(within(welcomeItem).getByRole("img", { name: "Bintje is waving" })).toBeInTheDocument();
    const asleepItem = screen.getByRole("listitem", { name: "mascot-asleep-animated" });
    expect(asleepItem).toHaveTextContent("Friterie closed: the “z z z” rise in a loop");
    expect(within(asleepItem).getByRole("img", { name: "Bintje is sleeping" })).toBeInTheDocument();
  });

  test("the lost mascot is shown with its question mark tilting", () => {
    render(<DesignPage />);

    const lostItem = screen.getByRole("listitem", { name: "mascot-lost-animated" });
    expect(lostItem).toHaveTextContent("Lost: the question mark tilts in a loop");
    expect(within(lostItem).getByRole("img", { name: "Bintje is lost" })).toBeInTheDocument();
    expect(within(lostItem).getByTestId("question-mark")).toHaveClass("motion-safe:animate-question-mark-tilt");
  });

  test("the message screen is shown with its mascot, title, text and button", () => {
    render(<DesignPage />);

    const screenItem = screen.getByRole("listitem", { name: "message-screen" });
    expect(screenItem).toHaveTextContent("A message and the way back to the start page");
    expect(within(screenItem).getByRole("img", { name: "Bintje is crying, its fries went soggy" })).toBeInTheDocument();
    expect(within(screenItem).getByRole("heading", { name: "Too late, the orders are closed" })).toBeInTheDocument();
    expect(screenItem).toHaveTextContent(
      "Camille Dupont closed the orders of this session. Join the next one a bit earlier!"
    );
    expect(within(screenItem).getByRole("button", { name: "Back to the start page" })).toBeInTheDocument();
  });

  test("a button replays the wave by drawing the welcome mascot again", () => {
    render(<DesignPage />);
    const welcomeItem = screen.getByRole("listitem", { name: "mascot-welcome-animated" });
    const armBeforeReplay = within(welcomeItem).getByTestId("arm-right");

    fireEvent.click(within(welcomeItem).getByRole("button", { name: "Replay the animation" }));

    expect(within(welcomeItem).getByTestId("arm-right")).not.toBe(armBeforeReplay);
  });

  test("the checkbox is shown unchecked and checked", () => {
    render(<DesignPage />);

    const uncheckedItem = screen.getByRole("listitem", { name: "checkbox" });
    const checkedItem = screen.getByRole("listitem", { name: "checkbox-checked" });
    expect(uncheckedItem).toHaveTextContent("Not ticked");
    expect(checkedItem).toHaveTextContent("Ticked");
    expect(within(uncheckedItem).getByRole("checkbox", { name: "The company pays" })).not.toBeChecked();
    expect(within(checkedItem).getByRole("checkbox", { name: "The company pays" })).toBeChecked();
  });

  test("a click checks the unchecked example of the checkbox", () => {
    render(<DesignPage />);
    const uncheckedItem = screen.getByRole("listitem", { name: "checkbox" });

    fireEvent.click(within(uncheckedItem).getByRole("checkbox"));

    expect(within(uncheckedItem).getByRole("checkbox")).toBeChecked();
  });

  test("a paid receipt is shown with its Paid sticker and no × button", () => {
    render(<DesignPage />);

    const paidItem = screen.getByRole("listitem", { name: "receipt-paid" });
    expect(paidItem).toHaveTextContent("Paid: no button to remove a line");
    expect(within(paidItem).getByRole("region", { name: "My order" })).toBeInTheDocument();
    expect(within(paidItem).getByText("Paid")).not.toHaveClass("motion-safe:animate-sticker-pop");
    expect(within(paidItem).queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
  });

  test("a button under the paid receipt replays the pop of its Paid sticker", () => {
    render(<DesignPage />);
    const paidItem = screen.getByRole("listitem", { name: "receipt-paid" });

    fireEvent.click(within(paidItem).getByRole("button", { name: "Replay the animation" }));

    expect(within(paidItem).getByText("Paid")).toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("an example of the animated mascots, the receipt and the button names its state above its component", () => {
    render(<DesignPage />);

    const mascotItem = screen.getByRole("listitem", { name: "mascot-asleep-animated" });
    const mascotStateName = within(mascotItem).getByText("Friterie closed: the “z z z” rise in a loop");
    const mascot = within(mascotItem).getByRole("img");
    expect(mascotStateName.compareDocumentPosition(mascot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const receiptItem = screen.getByRole("listitem", { name: "receipt-filled" });
    const receiptStateName = within(receiptItem).getByText("Filled");
    const receipt = within(receiptItem).getByRole("region", { name: "My cart" });
    expect(receiptStateName.compareDocumentPosition(receipt)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const buttonItem = screen.getByRole("listitem", { name: "button-main" });
    const buttonStateName = within(buttonItem).getByText("Main, normal");
    const button = within(buttonItem).getByRole("button");
    expect(buttonStateName.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("an example of the animated mascots, the receipt and the button is a framed card", () => {
    render(<DesignPage />);

    for (const exampleName of ["mascot-asleep-animated", "receipt-filled", "button-main"]) {
      expect(screen.getByRole("listitem", { name: exampleName })).toHaveClass("rounded-block", "border-line", "bg-block");
    }
  });

  test("a replay button of the animated mascots and the receipt is small, below the component and a line", () => {
    render(<DesignPage />);

    const mascotItem = screen.getByRole("listitem", { name: "mascot-welcome-animated" });
    const mascot = within(mascotItem).getByRole("img");
    const waveReplayButton = within(mascotItem).getByRole("button", { name: "Replay the animation" });
    expect(mascot.compareDocumentPosition(waveReplayButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(waveReplayButton).toHaveClass("text-note", "underline");
    const waveDemoZone = within(mascotItem).getByTestId("demo-zone");
    expect(waveDemoZone).toHaveClass("border-t-line");
    expect(waveDemoZone).toContainElement(waveReplayButton);
    const receiptItem = screen.getByRole("listitem", { name: "receipt-bounce" });
    const receipt = within(receiptItem).getByRole("region", { name: "My cart" });
    const bounceReplayButton = within(receiptItem).getByRole("button", { name: "Replay the bounce" });
    expect(receipt.compareDocumentPosition(bounceReplayButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(bounceReplayButton).toHaveClass("text-note", "underline");
    const bounceDemoZone = within(receiptItem).getByTestId("demo-zone");
    expect(bounceDemoZone).toHaveClass("border-t-line");
    expect(bounceDemoZone).toContainElement(bounceReplayButton);
  });

  test("the cards of a row get the same height, with or without a replay button", () => {
    render(<DesignPage />);

    for (const exampleName of ["mascot-welcome-animated", "mascot-asleep-animated"]) {
      expect(screen.getByRole("listitem", { name: exampleName })).toHaveClass("row-span-3", "grid-rows-subgrid");
    }
  });

  test("the component of a mascot or button example is centred in its card", () => {
    render(<DesignPage />);

    const mascot = within(screen.getByRole("listitem", { name: "mascot-asleep-animated" })).getByRole("img");
    expect(mascot).toHaveClass("mx-auto");
    const buttonItem = screen.getByRole("listitem", { name: "button-main" });
    expect(within(buttonItem).getByTestId("component-zone")).toHaveClass("justify-center");
    expect(within(buttonItem).getByTestId("component-wrapper")).toHaveClass("mx-auto", "w-fit");
  });

  test("the text of a component is not centred by its card", () => {
    render(<DesignPage />);

    const tileItem = screen.getByRole("listitem", { name: "tile-options" });
    expect(within(tileItem).getByTestId("component-zone")).not.toHaveClass("text-center");
  });

  test("a field, a banner, a top bar, a tile and a receipt take the full width of their card", () => {
    render(<DesignPage />);

    for (const exampleName of ["field", "banner-alert", "top-bar-session", "tile-options", "receipt-filled", "receipt-paid"]) {
      const componentWrapper = within(screen.getByRole("listitem", { name: exampleName })).getByTestId("component-wrapper");
      expect(componentWrapper).toHaveClass("w-full");
    }
  });

  test("the receipts of a row are aligned at the top of their cards", () => {
    render(<DesignPage />);

    for (const exampleName of ["receipt-filled", "receipt-empty", "receipt-bounce"]) {
      const componentZone = within(screen.getByRole("listitem", { name: exampleName })).getByTestId("component-zone");
      expect(componentZone).toHaveClass("justify-start");
      expect(componentZone).not.toHaveClass("justify-center");
    }
  });

  test("the yellow of the page goes under the awning trim of the top bar", () => {
    render(<DesignPage />);

    expect(screen.getByRole("main")).toHaveClass("-mt-6", "pt-6", "bg-page");
  });

  test("every component example outside the button, animated mascot and receipt sections is a framed card", () => {
    render(<DesignPage />);

    for (const exampleName of exampleNamesOutsideButtonAnimatedMascotAndReceiptSections) {
      expect(screen.getByRole("listitem", { name: exampleName })).toHaveClass("row-span-3", "border-line", "bg-block");
    }
  });

  test("every demo control is small and sits in the demo zone under the line", () => {
    render(<DesignPage />);

    const demoControls = [
      { exampleName: "mascot-welcome-animated", controlName: "Replay the animation" },
      { exampleName: "receipt-bounce", controlName: "Replay the bounce" },
      { exampleName: "top-bar-session", controlName: "Replay the animation" },
      { exampleName: "receipt-paid", controlName: "Replay the animation" },
      { exampleName: "block-shake", controlName: "Replay the animation" },
    ];
    for (const { exampleName, controlName } of demoControls) {
      const demoZone = within(screen.getByRole("listitem", { name: exampleName })).getByTestId("demo-zone");
      expect(demoZone).toHaveClass("border-t-line");
      expect(within(demoZone).getByRole("button", { name: controlName })).toHaveClass("text-note", "underline");
    }
  });

  test("a card without a demo control has no demo zone", () => {
    render(<DesignPage />);

    const buttonItem = screen.getByRole("listitem", { name: "button-main" });
    expect(within(buttonItem).queryByTestId("demo-zone")).not.toBeInTheDocument();
  });

  test("a component wider than its card does not widen the card", () => {
    render(<DesignPage />);

    expect(screen.getByRole("listitem", { name: "category-chips" })).toHaveClass("grid-cols-1");
  });

  test("the “Paid” sticker of the paid receipt does not cover the title of its card", () => {
    render(<DesignPage />);

    const paidItem = screen.getByRole("listitem", { name: "receipt-paid" });
    expect(within(paidItem).getByTestId("receipt-with-sticker")).toHaveClass("mt-tight");
  });

  test("the fields of a row are aligned at the top of their cards", () => {
    render(<DesignPage />);

    for (const exampleName of ["field", "field-hint", "field-error", "field-disabled"]) {
      const componentZone = within(screen.getByRole("listitem", { name: exampleName })).getByTestId("component-zone");
      expect(componentZone).toHaveClass("justify-start");
    }
  });

  test("the tiles of a row are aligned at the top of their cards", () => {
    render(<DesignPage />);

    for (const exampleName of ["tile-picture", "tile-no-picture", "tile-options"]) {
      const componentZone = within(screen.getByRole("listitem", { name: exampleName })).getByTestId("component-zone");
      expect(componentZone).toHaveClass("justify-start");
    }
  });

  test("the button that opens a modal is a secondary button in the middle of its card, not a demo control", () => {
    render(<DesignPage />);

    const modalExamples = [
      { exampleName: "modal-confirmation", buttonName: "Open the confirmation" },
      { exampleName: "modal-message", buttonName: "Open the message" },
      { exampleName: "modal-options", buttonName: "Open the options" },
    ];
    for (const { exampleName, buttonName } of modalExamples) {
      const modalItem = screen.getByRole("listitem", { name: exampleName });
      const componentZone = within(modalItem).getByTestId("component-zone");
      expect(within(componentZone).getByRole("button", { name: buttonName })).toHaveClass("bg-block", "shadow-hard-sm");
      expect(componentZone).toHaveClass("justify-center");
      expect(within(modalItem).getByTestId("component-wrapper")).toHaveClass("mx-auto", "w-fit");
      expect(within(modalItem).queryByTestId("demo-zone")).not.toBeInTheDocument();
    }
  });

  test("the text link is shown in a card", () => {
    render(<DesignPage />);

    const linkItem = screen.getByRole("listitem", { name: "text-link" });

    expect(linkItem).toHaveTextContent("A secondary action, in the text");
    expect(within(linkItem).getByRole("button", { name: "No account? Sign up" })).toHaveClass("underline");
  });

  test("a button replays the shake by drawing the block again", () => {
    render(<DesignPage />);
    const shakeItem = screen.getByRole("listitem", { name: "block-shake" });
    const blockBeforeReplay = within(shakeItem).getByText("The sign-in block");
    expect(blockBeforeReplay).toHaveClass("motion-safe:animate-shake");

    fireEvent.click(within(shakeItem).getByRole("button", { name: "Replay the animation" }));

    const blockAfterReplay = within(shakeItem).getByText("The sign-in block");
    expect(blockAfterReplay).not.toBe(blockBeforeReplay);
    expect(blockAfterReplay).toHaveClass("motion-safe:animate-shake");
  });

  test("the loader of a whole page is shown with its three fries", () => {
    render(<DesignPage />);

    const loaderItem = screen.getByRole("listitem", { name: "fries-loader" });

    expect(within(loaderItem).getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(within(loaderItem).getAllByTestId("fry")).toHaveLength(3);
  });

  test("the plain profile picture is shown at the top bar's size, then large", () => {
    render(<DesignPage />);

    const [smallPicture, largePicture] = within(screen.getByRole("listitem", { name: "picture-plain" })).getAllByRole("img");

    expect(smallPicture).toHaveClass("h-10", "w-10");
    expect(largePicture).toHaveClass("h-40", "w-40");
  });

  test("the profile picture is shown plain and with each accessory alone", () => {
    render(<DesignPage />);

    const picturesOf = (name: string) => within(screen.getByRole("listitem", { name })).getAllByRole("img");

    expect(picturesOf("picture-plain").map(drawnLayersOf)).toEqual([["layer-head"], ["layer-head"]]);
    for (const { id: groupId, accessories } of ACCESSORY_GROUPS) {
      for (const { id } of accessories) {
        const layers = groupId === "background" ? [`layer-${id}`, "layer-head"] : ["layer-head", `layer-${id}`];
        expect(screen.getByRole("listitem", { name: `picture-${id}` })).toHaveTextContent(englishAccessoryNames[id]);
        expect(picturesOf(`picture-${id}`).map(drawnLayersOf)).toEqual([layers, layers]);
      }
    }
  });

  test("the profile picture is shown with accessories of several groups together", () => {
    render(<DesignPage />);

    const combinations = screen.getAllByRole("listitem", { name: /^picture-combination-/ });

    expect(combinations).toHaveLength(4);
    for (const combination of combinations) {
      const [smallPicture] = within(combination).getAllByRole("img");
      expect(within(smallPicture).getAllByTestId(/^layer-/).length).toBeGreaterThan(2);
    }
  });

  test("a button lets the rain of fries fall, again at each click", () => {
    render(<DesignPage />);
    const rainItem = screen.getByRole("listitem", { name: "fry-rain" });
    const rainButton = within(rainItem).getByRole("button", { name: "Make it rain fries" });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
    fireEvent.click(rainButton);
    const firstRain = screen.getByTestId("fry-rain");

    fireEvent.click(rainButton);

    expect(screen.getByTestId("fry-rain")).not.toBe(firstRain);
  });
});
