import { fireEvent, render, screen, within } from "@testing-library/react";
import { drawnLayersOf } from "../components/design/testPictureLayers";
import { ACCESSORY_GROUPS, type AccessoryId } from "../config/accessories";
import { DesignPage } from "./DesignPage";
import { runTestsInFrench } from "../testLanguage";

const frenchAccessoryNames: Record<AccessoryId, string> = {
  "paper-hat": "Calot de friteur",
  crown: "Couronne du roi de la frite",
  "belgian-flag": "Petit drapeau belge",
  "ketchup-splash": "Giclée de ketchup",
  "onion-ring-glasses": "Rondelles d'oignon",
  sunglasses: "Lunettes noires",
  "heart-glasses": "Cœurs au ketchup",
  "diving-mask": "Masque de plongée dans l'huile",
  moustache: "Moustache en guidon",
  beard: "Barbe de friteur",
  "fry-in-mouth": "Frite au bec",
  "bubble-gum": "Bulle de chewing-gum",
  "yellow-background": "Jaune frite",
  "red-background": "Rouge ketchup",
  "green-background": "Vert cornichon",
  "awning-background": "Auvent de la baraque",
};

const colorTokens = [
  { name: "page", role: "Le fond de page, jaune frite", hex: "#FFC72C" },
  { name: "ink", role: "Le texte, les contours et les ombres", hex: "#34190A" },
  { name: "block", role: "Le fond d'un bloc : tuile, plaque, champ, fenêtre", hex: "#FFF3D1" },
  { name: "paper", role: "Le ticket, le bandeau, le fond d'une image", hex: "#FFFBEF" },
  { name: "action", role: "La seule action principale d'un écran", hex: "#D42E17" },
  { name: "alert", role: "Pas payé, fermé, erreur", hex: "#D42E17" },
  { name: "ok", role: "Payé, ouvert, réussi", hex: "#26793F" },
  { name: "disabled", role: "Le fond d'un contrôle désactivé", hex: "#E3D5B0" },
  { name: "disabled-ink", role: "Le texte d'un contrôle désactivé", hex: "#6B5B47" },
  { name: "fry", role: "Les frites, comme celles de Bintje", hex: "#FFB627" },
];

const spacingTokens = [
  { name: "tight", role: "Entre deux lignes ou deux petits contrôles d'un bloc", value: "8px" },
  { name: "inside", role: "La marge intérieure d'un bloc", value: "12px" },
  { name: "between", role: "Entre deux blocs, et entre un titre et son contenu", value: "16px" },
  { name: "edge", role: "Entre le contenu et le bord de la page", value: "24px (16px sous 640px de large)" },
  { name: "section", role: "Au-dessus d'un titre de section, et entre la barre du haut et le titre de la page", value: "40px" },
];

const textSizeTokens = [
  { name: "text-figure", role: "Un nombre seul, en grand, en display", value: "64px, interligne 1" },
  { name: "text-title", role: "Le titre de la page, en display", value: "32px, interligne 1.1" },
  { name: "text-heading", role: "Un titre de section, en display", value: "24px, interligne 1.1" },
  { name: "text-body", role: "Le texte par défaut", value: "16px, interligne 1.5" },
  { name: "text-note", role: "Un détail sous une ligne : options, rôle, indication", value: "13px, interligne 1.4" },
];

const mascotVersions = [
  { name: "rest", situation: "Le logo de la barre du haut" },
  { name: "welcome", situation: "La page de départ" },
  { name: "hungry", situation: "La connexion et le panier vide" },
  { name: "to-pay", situation: "La commande envoyée, à payer" },
  { name: "hug", situation: "La commande payée" },
  { name: "sad", situation: "Trop tard, ou commande non incluse" },
  { name: "asleep", situation: "La friterie fermée" },
  { name: "lost", situation: "La page introuvable" },
  { name: "carrying", situation: "La session fermée, pour son propriétaire" },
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

runTestsInFrench();

describe("DesignPage", () => {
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

    expect(screen.getByText("Texte blanc sur action, alert et ok.")).toBeInTheDocument();
    expect(screen.getByText("Jamais action ni alert comme couleur de texte sur page.")).toBeInTheDocument();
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
      expect(textSizeItem).toHaveTextContent("Une grande mitraillette");
    }
  });

  test("the image of each version of the mascot is described with the name Bintje", () => {
    render(<DesignPage />);

    for (const { name } of mascotVersions) {
      const versionItem = screen.getByRole("listitem", { name: `mascot-${name}` });
      expect(within(versionItem).getByRole("img")).toHaveAccessibleName(`Bintje, version ${name}`);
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

  test("each state of the button is shown with its name", () => {
    render(<DesignPage />);

    const buttonStates = [
      { name: "button-main", state: "Principal, normal", isDisabled: false, isBusy: false, colorClass: "bg-action" },
      { name: "button-main-disabled", state: "Principal, désactivé", isDisabled: true, isBusy: false, colorClass: "bg-disabled" },
      { name: "button-main-busy", state: "Principal, occupé", isDisabled: true, isBusy: true, colorClass: "bg-action" },
      { name: "button-secondary", state: "Secondaire, normal", isDisabled: false, isBusy: false, colorClass: "bg-block" },
      { name: "button-secondary-disabled", state: "Secondaire, désactivé", isDisabled: true, isBusy: false, colorClass: "bg-disabled" },
      { name: "button-secondary-busy", state: "Secondaire, occupé", isDisabled: true, isBusy: true, colorClass: "bg-block" },
    ];
    for (const { name, state, isDisabled, isBusy, colorClass } of buttonStates) {
      const stateItem = screen.getByRole("listitem", { name });
      expect(stateItem).toHaveTextContent(state);
      const button = within(stateItem).getByRole<HTMLButtonElement>("button");
      expect(button.disabled).toBe(isDisabled);
      expect(button).toHaveClass(colorClass);
      expect(within(stateItem).queryByRole("status", { name: "Chargement" }) !== null).toBe(isBusy);
    }
  });

  test("the round button is shown among the states of the button", () => {
    render(<DesignPage />);

    const roundItem = screen.getByRole("listitem", { name: "button-round" });
    expect(roundItem).toHaveTextContent("Rond : ajouter un article");
    expect(within(roundItem).getByRole("button", { name: "Ajouter Grand cornet" })).toHaveClass("rounded-full");
  });

  test("the link drawn as a button is shown among the states of the button", () => {
    render(<DesignPage />);

    const linkItem = screen.getByRole("listitem", { name: "button-link" });

    expect(linkItem).toHaveTextContent("Principal, un lien vers un autre site");
    expect(within(linkItem).getByRole("link", { name: "Commander sur Fritzy" })).toHaveClass("bg-action");
  });

  test("each state of the field is shown with its name", () => {
    render(<DesignPage />);

    const normalFieldItem = screen.getByRole("listitem", { name: "field" });
    expect(normalFieldItem).toHaveTextContent("Normal");
    expect(within(normalFieldItem).getByRole("textbox")).toBeEnabled();
    const hintFieldItem = screen.getByRole("listitem", { name: "field-hint" });
    expect(hintFieldItem).toHaveTextContent("Avec une indication");
    expect(within(hintFieldItem).getByRole("textbox")).toHaveAccessibleDescription(
      "Le code reçu de la personne qui a créé la session."
    );
    const errorFieldItem = screen.getByRole("listitem", { name: "field-error" });
    expect(errorFieldItem).toHaveTextContent("En erreur");
    expect(within(errorFieldItem).getByRole("alert")).toHaveTextContent("Aucune session avec ce code.");
    const disabledFieldItem = screen.getByRole("listitem", { name: "field-disabled" });
    expect(disabledFieldItem).toHaveTextContent("Désactivé");
    expect(within(disabledFieldItem).getByRole("textbox")).toBeDisabled();
  });

  test("each kind of badge is shown in its style with its name", () => {
    render(<DesignPage />);

    const badgeKinds = [
      { name: "badge-ok", text: "A payé", kind: "ok : payé, ouvert", styleClass: "bg-ok" },
      { name: "badge-alert", text: "N'a pas payé", kind: "alert : pas payé, fermé", styleClass: "bg-alert" },
      { name: "badge-neutral", text: "En attente", kind: "neutral : le reste", styleClass: "bg-block" },
      { name: "badge-empty", text: "Rien encore", kind: "empty : rien pour l'instant", styleClass: "border-dashed" },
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
    expect(spinnerItem).toHaveTextContent("Seul");
    expect(within(spinnerItem).getByRole("status", { name: "Chargement" })).toBeInTheDocument();
  });

  test("the top bar is shown with and without a session code", () => {
    render(<DesignPage />);

    const sessionItem = screen.getByRole("listitem", { name: "top-bar-session" });
    expect(sessionItem).toHaveTextContent("Avec un code de session");
    expect(sessionItem).toHaveTextContent("FRITE7");
    expect(within(sessionItem).getByRole("button", { name: "Copier le lien de la session FRITE7" })).toBeInTheDocument();
    expect(within(sessionItem).queryByText("Copié !")).not.toBeInTheDocument();
    expect(within(sessionItem).getByRole("button", { name: "Camille Dupont" })).toBeInTheDocument();
    const noSessionItem = screen.getByRole("listitem", { name: "top-bar-no-session" });
    expect(noSessionItem).toHaveTextContent("Sans code de session");
    expect(within(noSessionItem).queryByRole("button", { name: /Copier le lien/ })).not.toBeInTheDocument();
    expect(within(noSessionItem).getByRole("button", { name: "camille.dupont@example.com" })).toBeInTheDocument();
  });

  test("the top bar is shown after a copy and with the account block open", () => {
    render(<DesignPage />);

    const copiedItem = screen.getByRole("listitem", { name: "top-bar-copied" });
    expect(copiedItem).toHaveTextContent("Après un clic sur le code de la session");
    expect(within(copiedItem).getByText("Copié !")).toBeInTheDocument();
    const accountItem = screen.getByRole("listitem", { name: "top-bar-account-open" });
    expect(accountItem).toHaveTextContent("Le bloc « Mon compte » ouvert");
    const block = within(accountItem).getByRole("group", { name: "Mon compte" });
    expect(block).toHaveTextContent("camille.dupont@example.com");
    expect(within(block).getByRole("button", { name: "Se déconnecter" })).toBeInTheDocument();
  });

  test("a button under the top bar replays the copy animation of its session block", async () => {
    render(<DesignPage />);
    const sessionItem = screen.getByRole("listitem", { name: "top-bar-session" });

    fireEvent.click(within(sessionItem).getByRole("button", { name: "Rejouer l'animation" }));

    expect(await within(sessionItem).findByText("Copié !")).toHaveClass("motion-safe:animate-sticker-pop-and-fade");
  });

  test("each kind of banner is shown with its name", () => {
    render(<DesignPage />);

    const alertItem = screen.getByRole("listitem", { name: "banner-alert" });
    expect(alertItem).toHaveTextContent("alert : annoncé par un lecteur d'écran");
    expect(within(alertItem).getByRole("alert")).toHaveTextContent("FERMÉ");
    const neutralItem = screen.getByRole("listitem", { name: "banner-neutral" });
    expect(neutralItem).toHaveTextContent("neutral : une information");
    expect(neutralItem).toHaveTextContent("INFO");
    expect(within(neutralItem).queryByRole("alert")).not.toBeInTheDocument();
  });

  test("the category chips are shown with a selected chip and unselected ones", () => {
    render(<DesignPage />);

    const chipsItem = screen.getByRole("listitem", { name: "category-chips" });
    expect(chipsItem).toHaveTextContent("Une catégorie choisie");
    expect(within(chipsItem).getByRole("button", { name: "Frites", pressed: true })).toBeInTheDocument();
    expect(within(chipsItem).getByRole("button", { name: "Tout", pressed: false })).toBeInTheDocument();
    expect(within(chipsItem).getByRole("button", { name: "Sauces", pressed: false })).toBeInTheDocument();
  });

  test("the tile is shown with a picture, without a picture and with options", () => {
    render(<DesignPage />);

    const pictureItem = screen.getByRole("listitem", { name: "tile-picture" });
    expect(pictureItem).toHaveTextContent("Avec une image");
    expect(within(pictureItem).getByTestId("tile-picture")).toHaveAttribute("src", "/food-cornet.webp");
    const noPictureItem = screen.getByRole("listitem", { name: "tile-no-picture" });
    expect(noPictureItem).toHaveTextContent("Sans image");
    expect(within(noPictureItem).queryByTestId("tile-picture")).not.toBeInTheDocument();
    const optionsItem = screen.getByRole("listitem", { name: "tile-options" });
    expect(optionsItem).toHaveTextContent("Avec des options");
    expect(optionsItem).toHaveTextContent("Viande et sauce au choix");
  });

  test("the receipt is shown filled and empty", () => {
    render(<DesignPage />);

    const filledItem = screen.getByRole("listitem", { name: "receipt-filled" });
    expect(filledItem).toHaveTextContent("Rempli");
    expect(within(filledItem).getAllByRole("listitem")).toHaveLength(3);
    expect(within(filledItem).getByTestId("receipt-total")).toHaveTextContent("22,40 €");
    expect(within(filledItem).getByRole("button", { name: "Retirer Grand cornet" })).toBeInTheDocument();
    const emptyItem = screen.getByRole("listitem", { name: "receipt-empty" });
    expect(emptyItem).toHaveTextContent("Vide");
    expect(within(emptyItem).getByTestId("receipt-mascot")).toBeInTheDocument();
  });

  test("the empty receipt is also shown with an action under its text", () => {
    render(<DesignPage />);

    const actionItem = screen.getByRole("listitem", { name: "receipt-empty-action" });
    expect(actionItem).toHaveTextContent("Vide, avec une action");
    expect(within(actionItem).getByRole("button", { name: "Comme la dernière fois" })).toBeInTheDocument();
  });

  test("a button replays the bounce of a line of the receipt", () => {
    render(<DesignPage />);
    const bounceItem = screen.getByRole("listitem", { name: "receipt-bounce" });
    expect(bounceItem).toHaveTextContent("Après un ajout : la ligne ajoutée rebondit");
    const receipt = within(bounceItem).getByRole("region", { name: "Mon panier" });
    const [, addedLine] = within(receipt).getAllByRole("listitem");
    expect(addedLine).not.toHaveClass("motion-safe:animate-cart-bounce");

    fireEvent.click(within(bounceItem).getByRole("button", { name: "Rejouer le rebond" }));

    expect(addedLine).toHaveClass("motion-safe:animate-cart-bounce");
  });

  test("a button opens the confirmation, and the page shows which answer the person gave", () => {
    render(<DesignPage />);
    const confirmationItem = screen.getByRole("listitem", { name: "modal-confirmation" });
    expect(confirmationItem).toHaveTextContent("Confirmation : avant « J'ai payé »");

    fireEvent.click(within(confirmationItem).getByRole("button", { name: "Ouvrir la confirmation" }));
    const dialog = screen.getByRole("dialog", { name: "Vous avez bien payé ?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "J'ai payé" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(confirmationItem).toHaveTextContent("Réponse : J'ai payé");
  });

  test("a button opens the message, and the page shows that the person closed it", () => {
    render(<DesignPage />);
    const messageItem = screen.getByRole("listitem", { name: "modal-message" });
    expect(messageItem).toHaveTextContent("Message : une action pour fermer");

    fireEvent.click(within(messageItem).getByRole("button", { name: "Ouvrir le message" }));
    const dialog = screen.getByRole("dialog", { name: "Code de session manquant" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Fermer" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(messageItem).toHaveTextContent("Réponse : Fermer");
  });

  test("the page shows that the person cancelled the confirmation", () => {
    render(<DesignPage />);
    const confirmationItem = screen.getByRole("listitem", { name: "modal-confirmation" });

    fireEvent.click(within(confirmationItem).getByRole("button", { name: "Ouvrir la confirmation" }));
    const dialog = screen.getByRole("dialog", { name: "Vous avez bien payé ?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Annuler" }));

    expect(confirmationItem).toHaveTextContent("Réponse : Annuler");
  });

  test("a button opens one example of the options window, and Annuler closes it", () => {
    render(<DesignPage />);
    const optionsItem = screen.getByRole("listitem", { name: "modal-options" });
    expect(optionsItem).toHaveTextContent("Les options d'un article");

    fireEvent.click(within(optionsItem).getByRole("button", { name: "Ouvrir les options" }));
    const dialog = screen.getByRole("dialog", { name: "Mitraillette" });
    expect(within(dialog).getByRole("group", { name: "Sauce *" })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("the two mascots of the start page are shown animated", () => {
    render(<DesignPage />);

    const welcomeItem = screen.getByRole("listitem", { name: "mascot-welcome-animated" });
    expect(welcomeItem).toHaveTextContent("Accueil : le bras salue deux fois");
    expect(within(welcomeItem).getByRole("img", { name: "Bintje salue de la main" })).toBeInTheDocument();
    const asleepItem = screen.getByRole("listitem", { name: "mascot-asleep-animated" });
    expect(asleepItem).toHaveTextContent("Friterie fermée : les « z z z » montent en boucle");
    expect(within(asleepItem).getByRole("img", { name: "Bintje dort" })).toBeInTheDocument();
  });

  test("the lost mascot is shown with its question mark tilting", () => {
    render(<DesignPage />);

    const lostItem = screen.getByRole("listitem", { name: "mascot-lost-animated" });
    expect(lostItem).toHaveTextContent("Perdu : le point d'interrogation penche en boucle");
    expect(within(lostItem).getByRole("img", { name: "Bintje a perdu son chemin" })).toBeInTheDocument();
    expect(within(lostItem).getByTestId("question-mark")).toHaveClass("motion-safe:animate-question-mark-tilt");
  });

  test("the message screen is shown with its mascot, title, text and button", () => {
    render(<DesignPage />);

    const screenItem = screen.getByRole("listitem", { name: "message-screen" });
    expect(screenItem).toHaveTextContent("Un message et le retour à l'accueil");
    expect(within(screenItem).getByRole("img", { name: "Bintje pleure, ses frites sont ramollies" })).toBeInTheDocument();
    expect(within(screenItem).getByRole("heading", { name: "Trop tard, les commandes sont clôturées" })).toBeInTheDocument();
    expect(screenItem).toHaveTextContent(
      "Camille Dupont a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !"
    );
    expect(within(screenItem).getByRole("button", { name: "Retour à l'accueil" })).toBeInTheDocument();
  });

  test("a button replays the wave by drawing the welcome mascot again", () => {
    render(<DesignPage />);
    const welcomeItem = screen.getByRole("listitem", { name: "mascot-welcome-animated" });
    const armBeforeReplay = within(welcomeItem).getByTestId("arm-right");

    fireEvent.click(within(welcomeItem).getByRole("button", { name: "Rejouer l'animation" }));

    expect(within(welcomeItem).getByTestId("arm-right")).not.toBe(armBeforeReplay);
  });

  test("the checkbox is shown unchecked and checked", () => {
    render(<DesignPage />);

    const uncheckedItem = screen.getByRole("listitem", { name: "checkbox" });
    const checkedItem = screen.getByRole("listitem", { name: "checkbox-checked" });
    expect(uncheckedItem).toHaveTextContent("Non cochée");
    expect(checkedItem).toHaveTextContent("Cochée");
    expect(within(uncheckedItem).getByRole("checkbox", { name: "C'est la maison qui offre" })).not.toBeChecked();
    expect(within(checkedItem).getByRole("checkbox", { name: "C'est la maison qui offre" })).toBeChecked();
  });

  test("a click checks the unchecked example of the checkbox", () => {
    render(<DesignPage />);
    const uncheckedItem = screen.getByRole("listitem", { name: "checkbox" });

    fireEvent.click(within(uncheckedItem).getByRole("checkbox"));

    expect(within(uncheckedItem).getByRole("checkbox")).toBeChecked();
  });

  test("a paid receipt is shown with its Payé sticker and no × button", () => {
    render(<DesignPage />);

    const paidItem = screen.getByRole("listitem", { name: "receipt-paid" });
    expect(paidItem).toHaveTextContent("Payé : sans bouton pour retirer une ligne");
    expect(within(paidItem).getByRole("region", { name: "Ma commande" })).toBeInTheDocument();
    expect(within(paidItem).getByText("Payé")).not.toHaveClass("motion-safe:animate-sticker-pop");
    expect(within(paidItem).queryByRole("button", { name: /Retirer/ })).not.toBeInTheDocument();
  });

  test("a button under the paid receipt replays the pop of its Payé sticker", () => {
    render(<DesignPage />);
    const paidItem = screen.getByRole("listitem", { name: "receipt-paid" });

    fireEvent.click(within(paidItem).getByRole("button", { name: "Rejouer l'animation" }));

    expect(within(paidItem).getByText("Payé")).toHaveClass("motion-safe:animate-sticker-pop");
  });

  test("an example of the animated mascots, the receipt and the button names its state above its component", () => {
    render(<DesignPage />);

    const mascotItem = screen.getByRole("listitem", { name: "mascot-asleep-animated" });
    const mascotStateName = within(mascotItem).getByText("Friterie fermée : les « z z z » montent en boucle");
    const mascot = within(mascotItem).getByRole("img");
    expect(mascotStateName.compareDocumentPosition(mascot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const receiptItem = screen.getByRole("listitem", { name: "receipt-filled" });
    const receiptStateName = within(receiptItem).getByText("Rempli");
    const receipt = within(receiptItem).getByRole("region", { name: "Mon panier" });
    expect(receiptStateName.compareDocumentPosition(receipt)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const buttonItem = screen.getByRole("listitem", { name: "button-main" });
    const buttonStateName = within(buttonItem).getByText("Principal, normal");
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
    const waveReplayButton = within(mascotItem).getByRole("button", { name: "Rejouer l'animation" });
    expect(mascot.compareDocumentPosition(waveReplayButton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(waveReplayButton).toHaveClass("text-note", "underline");
    const waveDemoZone = within(mascotItem).getByTestId("demo-zone");
    expect(waveDemoZone).toHaveClass("border-t-line");
    expect(waveDemoZone).toContainElement(waveReplayButton);
    const receiptItem = screen.getByRole("listitem", { name: "receipt-bounce" });
    const receipt = within(receiptItem).getByRole("region", { name: "Mon panier" });
    const bounceReplayButton = within(receiptItem).getByRole("button", { name: "Rejouer le rebond" });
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

  test("every component example outside the « Bouton », « Mascottes animées » and « Ticket » sections is a framed card", () => {
    render(<DesignPage />);

    for (const exampleName of exampleNamesOutsideButtonAnimatedMascotAndReceiptSections) {
      expect(screen.getByRole("listitem", { name: exampleName })).toHaveClass("row-span-3", "border-line", "bg-block");
    }
  });

  test("every demo control is small and sits in the demo zone under the line", () => {
    render(<DesignPage />);

    const demoControls = [
      { exampleName: "mascot-welcome-animated", controlName: "Rejouer l'animation" },
      { exampleName: "receipt-bounce", controlName: "Rejouer le rebond" },
      { exampleName: "top-bar-session", controlName: "Rejouer l'animation" },
      { exampleName: "receipt-paid", controlName: "Rejouer l'animation" },
      { exampleName: "block-shake", controlName: "Rejouer l'animation" },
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

  test("the « Payé » sticker of the paid receipt does not cover the title of its card", () => {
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
      { exampleName: "modal-confirmation", buttonName: "Ouvrir la confirmation" },
      { exampleName: "modal-message", buttonName: "Ouvrir le message" },
      { exampleName: "modal-options", buttonName: "Ouvrir les options" },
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

    expect(within(linkItem).getByRole("button", { name: "Pas de compte ? S'inscrire" })).toHaveClass("underline");
  });

  test("a button replays the shake by drawing the block again", () => {
    render(<DesignPage />);
    const shakeItem = screen.getByRole("listitem", { name: "block-shake" });
    const blockBeforeReplay = within(shakeItem).getByText("Le bloc de connexion");
    expect(blockBeforeReplay).toHaveClass("motion-safe:animate-shake");

    fireEvent.click(within(shakeItem).getByRole("button", { name: "Rejouer l'animation" }));

    const blockAfterReplay = within(shakeItem).getByText("Le bloc de connexion");
    expect(blockAfterReplay).not.toBe(blockBeforeReplay);
    expect(blockAfterReplay).toHaveClass("motion-safe:animate-shake");
  });

  test("the loader of a whole page is shown with its three fries", () => {
    render(<DesignPage />);

    const loaderItem = screen.getByRole("listitem", { name: "fries-loader" });

    expect(within(loaderItem).getByRole("status", { name: "Chargement" })).toBeInTheDocument();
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
        expect(screen.getByRole("listitem", { name: `picture-${id}` })).toHaveTextContent(frenchAccessoryNames[id]);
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
    const rainButton = within(rainItem).getByRole("button", { name: "Faire pleuvoir les frites" });
    expect(screen.queryByTestId("fry-rain")).not.toBeInTheDocument();
    fireEvent.click(rainButton);
    const firstRain = screen.getByTestId("fry-rain");

    fireEvent.click(rainButton);

    expect(screen.getByTestId("fry-rain")).not.toBe(firstRain);
  });
});
