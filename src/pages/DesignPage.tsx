import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BLOCK_CLASSES } from "../components/design/blockClasses";
import {
  AsleepMascot,
  Badge,
  Banner,
  Button,
  ButtonLink,
  CategoryChips,
  Checkbox,
  ConfirmationModal,
  Field,
  FriesLoader,
  FryRain,
  LoadingSpinner,
  LostMascot,
  MessageModal,
  MessageScreen,
  PaidSticker,
  ProfilePicture,
  Receipt,
  TextLink,
  Tile,
  TopBar,
  WelcomeMascot,
} from "../components/design";
import { FOCUS_CLASSES } from "../components/design/focusClasses";
import { SHAKE_CLASSES } from "../components/design/shakeClasses";
import { getCopyLinkButtonName } from "../components/design/TopBar";
import { OptionsModal } from "../components/menu/OptionsModal";
import { useAddBounce } from "../hooks/useAddBounce";
import { ACCESSORY_GROUPS, type AccessoryId } from "../config/accessories";
import colors from "../config/colors.json";
import spacing from "../config/spacing.json";
import textSizes from "../config/textSizes.json";
import { MenuItemT } from "../types/menu";

// Les classes sont écrites en entier : Tailwind ne génère pas une classe composée à l'exécution.
const COLOR_TOKENS: { name: keyof typeof colors; role: string; swatchClass: string }[] = [
  { name: "page", role: "Le fond de page, jaune frite", swatchClass: "bg-page" },
  { name: "ink", role: "Le texte, les contours et les ombres", swatchClass: "bg-ink" },
  { name: "block", role: "Le fond d'un bloc : tuile, plaque, champ, fenêtre", swatchClass: "bg-block" },
  { name: "paper", role: "Le ticket, le bandeau, le fond d'une image", swatchClass: "bg-paper" },
  { name: "action", role: "La seule action principale d'un écran", swatchClass: "bg-action" },
  { name: "alert", role: "Pas payé, fermé, erreur", swatchClass: "bg-alert" },
  { name: "ok", role: "Payé, ouvert, réussi", swatchClass: "bg-ok" },
  { name: "disabled", role: "Le fond d'un contrôle désactivé", swatchClass: "bg-disabled" },
  { name: "disabled-ink", role: "Le texte d'un contrôle désactivé", swatchClass: "bg-disabled-ink" },
  { name: "fry", role: "Les frites, comme celles de Bintje", swatchClass: "bg-fry" },
];

const FONT_TOKENS = [
  {
    name: "display",
    familyAndWeights: "Lilita One 400",
    role: "Les titres, les prix, les boutons",
    samples: [{ text: "Une grande mitraillette 22,40 €", sampleClass: "font-display text-title" }],
  },
  {
    name: "body",
    familyAndWeights: "Rubik 400, 500, 700",
    role: "Tout le reste",
    samples: [
      { text: "Votre commande part à la friterie quand elle est payée.", sampleClass: "font-body" },
      { text: "Andalouse, sans sel, deuxième viande", sampleClass: "font-body font-medium" },
      { text: "La friterie est fermée", sampleClass: "font-body font-bold" },
    ],
  },
  {
    name: "till",
    familyAndWeights: "IBM Plex Mono 400, 500",
    role: "Le ticket seulement",
    samples: [
      { text: "2× Brochette .... 9,00 €", sampleClass: "font-till" },
      { text: "TOTAL 22,40 €", sampleClass: "font-till font-medium" },
    ],
  },
];

const SHAPE_TOKENS = [
  { name: "border-line", role: "Le contour de chaque bloc", sampleClass: "" },
  { name: "shadow-hard", role: "L'ombre d'un bloc", sampleClass: "shadow-hard" },
  { name: "shadow-hard-sm", role: "L'ombre d'un petit contrôle", sampleClass: "shadow-hard-sm" },
  { name: "rounded-block", role: "L'arrondi d'un bloc", sampleClass: "rounded-block" },
  { name: "rounded-sticker", role: "L'arrondi d'une étiquette de prix", sampleClass: "rounded-sticker" },
];

const WHITE_TEXT_SAMPLES = [
  { name: "action", sampleClass: "bg-action" },
  { name: "alert", sampleClass: "bg-alert" },
  { name: "ok", sampleClass: "bg-ok" },
];

const SPACING_TOKENS: { name: keyof typeof spacing.steps; role: string; barClass: string }[] = [
  { name: "tight", role: "Entre deux lignes ou deux petits contrôles d'un bloc", barClass: "w-tight" },
  { name: "inside", role: "La marge intérieure d'un bloc", barClass: "w-inside" },
  { name: "between", role: "Entre deux blocs, et entre un titre et son contenu", barClass: "w-between" },
  { name: "edge", role: "Entre le contenu et le bord de la page", barClass: "w-edge" },
  { name: "section", role: "Au-dessus d'un titre de section, et entre la barre du haut et le titre de la page", barClass: "w-section" },
];

const TEXT_SIZE_TOKENS: { name: keyof typeof textSizes; role: string; sampleClass: string }[] = [
  { name: "figure", role: "Un nombre seul, en grand, en display", sampleClass: "font-display text-figure" },
  { name: "title", role: "Le titre de la page, en display", sampleClass: "font-display text-title" },
  { name: "heading", role: "Un titre de section, en display", sampleClass: "font-display text-heading" },
  { name: "body", role: "Le texte par défaut", sampleClass: "text-body" },
  { name: "note", role: "Un détail sous une ligne : options, rôle, indication", sampleClass: "text-note" },
];

const MASCOT_VERSIONS = [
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

const PROFILE_PICTURE_COMBINATIONS: { name: string; accessoryIds: AccessoryId[] }[] = [
  { name: "Le friteur", accessoryIds: ["paper-hat", "moustache", "awning-background"] },
  { name: "Le roi de la frite", accessoryIds: ["crown", "beard", "red-background"] },
  { name: "Le plongeur", accessoryIds: ["ketchup-splash", "diving-mask", "bubble-gum", "green-background"] },
  { name: "La star", accessoryIds: ["belgian-flag", "sunglasses", "fry-in-mouth", "yellow-background"] },
];

const RECEIPT_SAMPLE_LINES = [
  { id: "cornet", quantity: 1, name: "Grand cornet", options: "Sans sel", linePrice: 3.3 },
  { id: "burger", quantity: 1, name: "Chicken burger", options: "Algérienne, deuxième viande, fromage", linePrice: 10 },
  { id: "brochette", quantity: 2, name: "Brochette pilons de poulet", linePrice: 9 },
];

const CATEGORY_SAMPLES = [
  { id: "fries", name: "Frites" },
  { id: "snacks", name: "Snacks" },
  { id: "sauces", name: "Sauces" },
];

// Un exemple d'article : un groupe obligatoire à un choix, et un groupe à deux choix au plus.
const OPTIONS_SAMPLE_ITEM: MenuItemT = {
  id: "mitraillette",
  name: { fr: "Mitraillette" },
  description: { fr: "Une demi-baguette, des frites, une viande et une sauce." },
  price: { regular: 4.5, discounted: 0 },
  category: { id: "snacks", name: { fr: "Snacks" }, shorten: false },
  category_sort: "1",
  sort: "1",
  image: "",
  active: true,
  hidden: false,
  options: [
    {
      id: "sauce",
      restaurant: "friterie",
      name: { fr: "Sauce" },
      type: 1,
      options: [
        { id: 1, name: { fr: "Andalouse" }, price: {}, active: true },
        { id: 2, name: { fr: "Algérienne" }, price: {}, active: true },
      ],
      active: true,
      sort: 1,
      max: 1,
      required: true,
      shorten: false,
    },
    {
      id: "extras",
      restaurant: "friterie",
      name: { fr: "Suppléments" },
      type: 1,
      options: [
        { id: 3, name: { fr: "Fromage" }, price: { regular: "0.50" }, active: true },
        { id: 4, name: { fr: "Bacon" }, price: { regular: "1" }, active: true },
        { id: 5, name: { fr: "Deuxième viande" }, price: { regular: "2.60" }, active: true },
      ],
      active: true,
      sort: 2,
      max: 2,
      required: false,
      shorten: false,
    },
  ],
};

const PERSON_WITHOUT_NAME = { email: "camille.dupont@example.com", accessoryIds: [], onOpenProfile: () => {}, onSignOut: () => {} };
const NAMED_PERSON = { ...PERSON_WITHOUT_NAME, fullName: "Camille Dupont", accessoryIds: ["paper-hat", "moustache", "awning-background"] };

const VERTICAL_ALIGNMENT_CLASSES = {
  center: "justify-center",
  top: "justify-start",
};

const COMPONENT_WIDTH_CLASSES = {
  own: "mx-auto w-fit max-w-full",
  full: "w-full",
};

const STATE_LIST_LAYOUT_CLASSES = {
  columns: "sm:grid-cols-3",
  rows: "",
};

export const DesignPage: React.FC = () => {
  // La marge négative fait passer le fond jaune derrière le bord festonné de la barre du haut.
  return (
    <main className="-mt-6 flex-1 bg-page px-edge pt-6 pb-section text-left font-body text-body text-ink">
      <div className="mx-auto max-w-4xl space-y-section pt-section">
        <h1 className="font-display text-title uppercase">Les styles d'OnlyFries</h1>
        <ColorSection />
        <ColorRuleSection />
        <FontSection />
        <ShapeSection />
        <SpacingAndTextSizeSection />
        <MascotSection />
        <ProfilePictureSection />
        <ComponentSection />
      </div>
    </main>
  );
};

const ColorSection: React.FC = () => (
  <DesignSection title="Couleurs">
    <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
      {COLOR_TOKENS.map(({ name, role, swatchClass }) => (
        <li
          key={name}
          aria-label={name}
          className={`overflow-hidden ${BLOCK_CLASSES}`}
        >
          <div className={`h-16 border-b-line border-ink ${swatchClass}`}></div>
          <div className="space-y-tight p-inside">
            <p className="font-bold">{name}</p>
            <p className="text-note">{role}</p>
            <p className="text-note font-medium">{colors[name]}</p>
          </div>
        </li>
      ))}
    </ul>
  </DesignSection>
);

const DesignSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h2 className="mb-between font-display text-heading uppercase">{title}</h2>
    {children}
  </section>
);

const ColorRuleSection: React.FC = () => (
  <DesignSection title="Règles de couleur">
    <div className="space-y-tight">
      <p>Texte blanc sur action, alert et ok.</p>
      <p>Jamais action ni alert comme couleur de texte sur page.</p>
    </div>
    <div className="mt-between flex flex-wrap gap-tight">
      {WHITE_TEXT_SAMPLES.map(({ name, sampleClass }) => (
        <span
          key={name}
          className={`rounded-block border-line border-ink px-inside py-tight font-display text-white shadow-hard-sm ${sampleClass}`}
        >
          {name}
        </span>
      ))}
    </div>
  </DesignSection>
);

const FontSection: React.FC = () => (
  <DesignSection title="Polices">
    <ul className="space-y-between">
      {FONT_TOKENS.map(({ name, familyAndWeights, role, samples }) => (
        <li key={name} aria-label={name} className={`p-inside ${BLOCK_CLASSES}`}>
          <p className="text-note">
            <span className="font-bold">{name}</span> : {familyAndWeights}. {role}.
          </p>
          <FontSamples samples={samples} />
        </li>
      ))}
    </ul>
  </DesignSection>
);

const FontSamples: React.FC<{ samples: { text: string; sampleClass: string }[] }> = ({ samples }) => (
  <>
    {samples.map(({ text, sampleClass }) => (
      <p key={text} className={`mt-tight ${sampleClass}`}>
        {text}
      </p>
    ))}
  </>
);

const ShapeSection: React.FC = () => (
  <DesignSection title="Contour, ombres et arrondis">
    <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
      {SHAPE_TOKENS.map(({ name, role, sampleClass }) => (
        <li key={name} aria-label={name}>
          <div className={`h-16 border-line border-ink bg-block ${sampleClass}`}></div>
          <div className="mt-tight space-y-tight">
            <p className="font-bold">{name}</p>
            <p className="text-note">{role}</p>
          </div>
        </li>
      ))}
    </ul>
  </DesignSection>
);

const SpacingAndTextSizeSection: React.FC = () => (
  <DesignSection title="Espacements et tailles de texte">
    <div className="space-y-between">
      <SpacingList />
      <TextSizeList />
    </div>
  </DesignSection>
);

const SpacingList: React.FC = () => (
  <ul className={`space-y-between p-inside ${BLOCK_CLASSES}`}>
    {SPACING_TOKENS.map(({ name, role, barClass }) => (
      <li key={name} aria-label={name} className="space-y-tight">
        <p className="text-note">
          <span className="font-bold">{name}</span> : {getSpacingValue(name)}. {role}.
        </p>
        <div className={`h-inside bg-ink ${barClass}`}></div>
      </li>
    ))}
  </ul>
);

const getSpacingValue = (name: keyof typeof spacing.steps) => {
  if (name === "edge") {
    return `${spacing.steps.edge} (${spacing.edgeOnPhone} sous 640px de large)`;
  }

  return spacing.steps[name];
};

const TextSizeList: React.FC = () => (
  <ul className={`space-y-between p-inside ${BLOCK_CLASSES}`}>
    {TEXT_SIZE_TOKENS.map(({ name, role, sampleClass }) => (
      <li key={name} aria-label={`text-${name}`} className="space-y-tight">
        <p className="text-note">
          <span className="font-bold">text-{name}</span> : {textSizes[name].size}, interligne{" "}
          {textSizes[name].lineHeight}. {role}.
        </p>
        <p className={sampleClass}>Une grande mitraillette</p>
      </li>
    ))}
  </ul>
);

const MascotSection: React.FC = () => (
  <DesignSection title="Mascotte">
    <p className="mb-between">Jamais sur ink : son contour y disparaît.</p>
    <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
      {MASCOT_VERSIONS.map(({ name, situation }) => (
        <li key={name} aria-label={`mascot-${name}`}>
          <img src={`/mascot/${name}.svg`} alt={`Bintje, version ${name}`} className="mx-auto h-40" />
          <div className="mt-tight space-y-tight">
            <p className="font-bold">{name}</p>
            <p className="text-note">{situation}</p>
          </div>
        </li>
      ))}
    </ul>
  </DesignSection>
);

const ProfilePictureSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title="Image de profil">
      <div className="space-y-between">
        <ComponentStateList title="Sans accessoire">
          <ProfilePictureCard name="picture-plain" state="La tête seule" accessoryIds={[]} />
        </ComponentStateList>
        {ACCESSORY_GROUPS.map((group) => (
          <ComponentStateList key={group.id} title={t(group.nameKey)}>
            {group.accessories.map(({ id, nameKey }) => (
              <ProfilePictureCard key={id} name={`picture-${id}`} state={t(nameKey)} accessoryIds={[id]} />
            ))}
          </ComponentStateList>
        ))}
        <ComponentStateList title="Ensemble">
          {PROFILE_PICTURE_COMBINATIONS.map(({ name, accessoryIds }, combinationIndex) => (
            <ProfilePictureCard key={name} name={`picture-combination-${combinationIndex + 1}`} state={name} accessoryIds={accessoryIds} />
          ))}
        </ComponentStateList>
      </div>
    </DesignSection>
  );
};

// La taille de la barre du haut, puis une grande taille.
const ProfilePictureCard: React.FC<{ name: string; state: string; accessoryIds: AccessoryId[] }> = ({ name, state, accessoryIds }) => (
  <ComponentStateCard name={name} state={state}>
    <div className="flex items-center gap-between">
      <ProfilePicture accessoryIds={accessoryIds} label={`Bintje, ${state}`} className="h-10 w-10" />
      <ProfilePicture accessoryIds={accessoryIds} label={`Bintje, ${state}`} className="h-40 w-40" />
    </div>
  </ComponentStateCard>
);

const ComponentSection: React.FC = () => (
  <DesignSection title="Composants">
    <div className="space-y-between">
      <ButtonStates />
      <TextLinkStates />
      <FieldStates />
      <CheckboxStates />
      <AnimatedMascotStates />
      <BadgeStates />
      <BannerStates />
      <TopBarStates />
      <CategoryChipsStates />
      <TileStates />
      <ReceiptStates />
      <PaidReceiptStates />
      <ModalStates />
      <FryRainStates />
      <ShakeStates />
      <MessageScreenStates />
      <ComponentStateList title="Indicateur de chargement">
        <ComponentStateCard name="loading-spinner" state="Seul">
          <LoadingSpinner />
        </ComponentStateCard>
        <ComponentStateCard name="fries-loader" state="Une page entière qui charge">
          <FriesLoader />
        </ComponentStateCard>
      </ComponentStateList>
    </div>
  </DesignSection>
);

const ButtonStates: React.FC = () => (
  <ComponentStateList title="Bouton">
    <ComponentStateCard name="button-main" state="Principal, normal">
      <Button>Créer la session</Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-main-disabled" state="Principal, désactivé">
      <Button disabled>Créer la session</Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-main-busy" state="Principal, occupé">
      <Button busy>Créer la session</Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-secondary" state="Secondaire, normal">
      <Button variant="secondary">Rejoindre</Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-secondary-disabled" state="Secondaire, désactivé">
      <Button variant="secondary" disabled>
        Rejoindre
      </Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-secondary-busy" state="Secondaire, occupé">
      <Button variant="secondary" busy>
        Rejoindre
      </Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-round" state="Rond : ajouter un article">
      <Button shape="round" aria-label="Ajouter Grand cornet">
        +
      </Button>
    </ComponentStateCard>
    <ComponentStateCard name="button-link" state="Principal, un lien vers un autre site">
      <ButtonLink href="https://app.fritzy.be" target="_blank" rel="noopener noreferrer">
        Commander sur Fritzy
      </ButtonLink>
    </ComponentStateCard>
  </ComponentStateList>
);

// Sur cette page, le lien ne change rien.
const TextLinkStates: React.FC = () => (
  <ComponentStateList title="Lien">
    <ComponentStateCard name="text-link" state="Une action secondaire, dans le texte">
      <TextLink onClick={() => {}}>Pas de compte ? S'inscrire</TextLink>
    </ComponentStateCard>
  </ComponentStateList>
);

const FieldStates: React.FC = () => (
  <ComponentStateList title="Champ">
    <ComponentStateCard name="field" componentWidth="full" verticalAlignment="top" state="Normal">
      <Field label="Code de session" />
    </ComponentStateCard>
    <ComponentStateCard name="field-hint" componentWidth="full" verticalAlignment="top" state="Avec une indication">
      <Field label="Code de session" hint="Le code reçu de la personne qui a créé la session." />
    </ComponentStateCard>
    <ComponentStateCard name="field-error" componentWidth="full" verticalAlignment="top" state="En erreur">
      <Field label="Code de session" defaultValue="FRITE0" error="Aucune session avec ce code." />
    </ComponentStateCard>
    <ComponentStateCard name="field-disabled" componentWidth="full" verticalAlignment="top" state="Désactivé">
      <Field label="Code de session" defaultValue="VIDE24" disabled />
    </ComponentStateCard>
  </ComponentStateList>
);

const CheckboxStates: React.FC = () => (
  <ComponentStateList title="Case à cocher">
    <ComponentStateCard name="checkbox" state="Non cochée">
      <Checkbox label="C'est la maison qui offre" />
    </ComponentStateCard>
    <ComponentStateCard name="checkbox-checked" state="Cochée">
      <Checkbox label="C'est la maison qui offre" defaultChecked />
    </ComponentStateCard>
  </ComponentStateList>
);

const AnimatedMascotStates: React.FC = () => (
  <ComponentStateList title="Mascottes animées">
    <WaveExample />
    <ComponentStateCard name="mascot-asleep-animated" state="Friterie fermée : les « z z z » montent en boucle">
      <AsleepMascot className="mx-auto h-40" />
    </ComponentStateCard>
    <ComponentStateCard name="mascot-lost-animated" state="Perdu : le point d'interrogation penche en boucle">
      <LostMascot className="mx-auto h-40" />
    </ComponentStateCard>
  </ComponentStateList>
);

// La clé recrée la mascotte à chaque clic : le salut repart du début.
const WaveExample: React.FC = () => {
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="mascot-welcome-animated"
      state="Accueil : le bras salue deux fois"
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>Rejouer l'animation</DemoControl>}
    >
      <WelcomeMascot key={replayCount} className="mx-auto h-40" />
    </ComponentStateCard>
  );
};

const FryRainStates: React.FC = () => (
  <ComponentStateList title="Pluie de frites">
    <FryRainExample />
  </ComponentStateList>
);

// La clé recrée la pluie à chaque clic : elle repart du haut.
const FryRainExample: React.FC = () => {
  const [rainCount, setRainCount] = useState(0);

  return (
    <ComponentStateCard name="fry-rain" state="Commande confirmée : une fois, pendant 3 secondes">
      <Button variant="secondary" onClick={() => setRainCount((count) => count + 1)}>
        Faire pleuvoir les frites
      </Button>
      {rainCount > 0 && <FryRain key={rainCount} />}
    </ComponentStateCard>
  );
};

const ShakeStates: React.FC = () => (
  <ComponentStateList title="Secousse">
    <ShakeExample />
  </ComponentStateList>
);

// La clé recrée le bloc à chaque clic : la secousse repart du début.
const ShakeExample: React.FC = () => {
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="block-shake"
      state="Connexion refusée : le bloc tremble"
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>Rejouer l'animation</DemoControl>}
    >
      <p key={replayCount} className={`p-between ${BLOCK_CLASSES} ${SHAKE_CLASSES}`}>
        Le bloc de connexion
      </p>
    </ComponentStateCard>
  );
};

// Sur cette page, « Retour à l'accueil » ne mène nulle part.
const MessageScreenStates: React.FC = () => (
  <ComponentStateList title="Écran de message" layout="rows">
    <ComponentStateCard name="message-screen" componentWidth="full" state="Un message et le retour à l'accueil">
      {/* Cet espace compense la marge négative de l'écran : sans lui, l'écran déborde sur le haut de la carte. */}
      <div className="pt-6">
        <MessageScreen
          mascot={<img src="/mascot/sad.svg" alt="Bintje pleure, ses frites sont ramollies" className="mx-auto h-40" />}
          title="Trop tard, les commandes sont clôturées"
          text="Camille Dupont a clôturé les commandes de cette session. Rejoignez la prochaine un peu plus tôt !"
          onGoToStartPage={() => {}}
        />
      </div>
    </ComponentStateCard>
  </ComponentStateList>
);

const BadgeStates: React.FC = () => (
  <ComponentStateList title="Badge">
    <ComponentStateCard name="badge-ok" state="ok : payé, ouvert">
      <Badge variant="ok">A payé</Badge>
    </ComponentStateCard>
    <ComponentStateCard name="badge-alert" state="alert : pas payé, fermé">
      <Badge variant="alert">N'a pas payé</Badge>
    </ComponentStateCard>
    <ComponentStateCard name="badge-neutral" state="neutral : le reste">
      <Badge variant="neutral">En attente</Badge>
    </ComponentStateCard>
    <ComponentStateCard name="badge-empty" state="empty : rien pour l'instant">
      <Badge variant="empty">Rien encore</Badge>
    </ComponentStateCard>
  </ComponentStateList>
);

const BannerStates: React.FC = () => (
  <ComponentStateList title="Bandeau" layout="rows">
    <ComponentStateCard name="banner-alert" componentWidth="full" state="alert : annoncé par un lecteur d'écran">
      <Banner variant="alert" tag="FERMÉ">
        La friterie est fermée. Elle rouvre mercredi à 11h30.
      </Banner>
    </ComponentStateCard>
    <ComponentStateCard name="banner-neutral" componentWidth="full" state="neutral : une information">
      <Banner variant="neutral" tag="INFO">
        Les commandes partent à la friterie à 11h30.
      </Banner>
    </ComponentStateCard>
  </ComponentStateList>
);

// La page est publique : la personne et le code sont des exemples. Le bloc de session ne copie rien,
// « Mon profil » n'ouvre rien, « Se déconnecter » ne déconnecte personne et la mascotte ne mène nulle part.
const TopBarStates: React.FC = () => (
  <ComponentStateList title="Barre du haut" layout="rows">
    <SessionCopyExample />
    <ComponentStateCard name="top-bar-no-session" componentWidth="full" state="Sans code de session, pour une personne sans nom">
      <TopBar person={PERSON_WITHOUT_NAME} onGoToStartPage={() => {}} />
    </ComponentStateCard>
    <ComponentStateCard name="top-bar-copied" componentWidth="full" state="Après un clic sur le code de la session">
      <TopBar
        person={NAMED_PERSON}
        session={{ code: "FRITE7", onCopy: () => {}, isLinkInitiallyCopied: true }}
        onGoToStartPage={() => {}}
      />
    </ComponentStateCard>
    <ComponentStateCard name="top-bar-account-open" componentWidth="full" state="Le bloc « Mon compte » ouvert">
      {/* La marge laisse la place au bloc, qui déborde sous la barre. */}
      <div className="pb-48">
        <TopBar person={{ ...NAMED_PERSON, isBlockInitiallyOpen: true }} onGoToStartPage={() => {}} />
      </div>
    </ComponentStateCard>
  </ComponentStateList>
);

// Le bouton clique sur le bloc de session : l'animation rejouée est celle d'un vrai clic.
const SessionCopyExample: React.FC = () => {
  const sessionCode = "FRITE7";
  const exampleRef = useRef<HTMLDivElement>(null);
  const replayCopy = () => exampleRef.current?.querySelector<HTMLButtonElement>(`[aria-label="${getCopyLinkButtonName(sessionCode)}"]`)?.click();

  return (
    <ComponentStateCard
      name="top-bar-session"
      componentWidth="full"
      state="Avec un code de session"
      demoControl={<DemoControl onClick={replayCopy}>Rejouer l'animation</DemoControl>}
    >
      <div ref={exampleRef}>
        <TopBar person={NAMED_PERSON} session={{ code: sessionCode, onCopy: () => {} }} onGoToStartPage={() => {}} />
      </div>
    </ComponentStateCard>
  );
};

// Sur cette page, un clic sur une catégorie ne change rien.
const CategoryChipsStates: React.FC = () => (
  <ComponentStateList title="Catégories" layout="rows">
    <ComponentStateCard name="category-chips" state="Une catégorie choisie, les autres non">
      <CategoryChips categories={CATEGORY_SAMPLES} selectedCategoryId="fries" onSelect={() => {}} />
    </ComponentStateCard>
  </ComponentStateList>
);

// Sur cette page, « Ajouter » n'ajoute rien.
const TileStates: React.FC = () => (
  <ComponentStateList title="Tuile">
    <ComponentStateCard name="tile-picture" componentWidth="full" verticalAlignment="top" state="Avec une image">
      <Tile name="Grand cornet" price={3.3} imageUrl="/food-cornet.webp" onAdd={() => {}} />
    </ComponentStateCard>
    <ComponentStateCard name="tile-no-picture" componentWidth="full" verticalAlignment="top" state="Sans image">
      <Tile name="Fricandelle" price={2.2} onAdd={() => {}} />
    </ComponentStateCard>
    <ComponentStateCard name="tile-options" componentWidth="full" verticalAlignment="top" state="Avec des options">
      <Tile name="Mitraillette" options="Viande et sauce au choix" price={4.5} onAdd={() => {}} />
    </ComponentStateCard>
  </ComponentStateList>
);

// Sur cette page, « × » ne retire rien.
const ReceiptStates: React.FC = () => (
  <ComponentStateList title="Ticket">
    <ComponentStateCard name="receipt-filled" componentWidth="full" state="Rempli" verticalAlignment="top">
      <Receipt title="Mon panier" lines={RECEIPT_SAMPLE_LINES} serviceFee={0.1} total={22.4} onRemoveLine={() => {}} />
    </ComponentStateCard>
    <ComponentStateCard name="receipt-empty" componentWidth="full" state="Vide" verticalAlignment="top">
      <Receipt title="Mon panier" lines={[]} serviceFee={0} total={0} onRemoveLine={() => {}} />
    </ComponentStateCard>
    <ComponentStateCard name="receipt-empty-action" componentWidth="full" state="Vide, avec une action" verticalAlignment="top">
      <Receipt
        title="Mon panier"
        lines={[]}
        serviceFee={0}
        total={0}
        emptyContent={<Button variant="secondary">Comme la dernière fois</Button>}
      />
    </ComponentStateCard>
    <ReceiptBounceExample />
  </ComponentStateList>
);

// Le bouton refait l'ajout de la seconde ligne : le rebond rejoué est celui d'un vrai ajout.
const ReceiptBounceExample: React.FC = () => {
  const [addRank, setAddRank] = useState(0);
  const [firstLine, secondLine] = RECEIPT_SAMPLE_LINES;
  const addedLine = { ...secondLine, addRank };
  const { isLineBouncing } = useAddBounce([addedLine]);
  const lines = [firstLine, { ...addedLine, isBouncing: isLineBouncing(addedLine) }];

  return (
    <ComponentStateCard
      name="receipt-bounce"
      componentWidth="full"
      state="Après un ajout : la ligne ajoutée rebondit"
      verticalAlignment="top"
      demoControl={<DemoControl onClick={() => setAddRank((rank) => rank + 1)}>Rejouer le rebond</DemoControl>}
    >
      <Receipt title="Mon panier" lines={lines} serviceFee={0.1} total={13.4} onRemoveLine={() => {}} />
    </ComponentStateCard>
  );
};

const PaidReceiptStates: React.FC = () => (
  <ComponentStateList title="Ticket payé">
    <PaidReceiptExample />
  </ComponentStateList>
);

const PaidReceiptExample: React.FC = () => {
  // Reste à 0 tant que rien n'est rejoué : la pastille montrée d'emblée ne bouge pas.
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="receipt-paid"
      componentWidth="full"
      state="Payé : sans bouton pour retirer une ligne"
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>Rejouer l'animation</DemoControl>}
    >
      {/* La marge laisse la place à la pastille, qui dépasse au-dessus du ticket. */}
      <div data-testid="receipt-with-sticker" className="relative mt-tight">
        <Receipt title="Ma commande" personName="Camille Dupont" lines={RECEIPT_SAMPLE_LINES} serviceFee={0.1} total={22.4} />
        {/* La clé recrée la pastille à chaque clic : son animation repart du début. */}
        <PaidSticker key={replayCount} animation={replayCount > 0 ? "played" : "none"} />
      </div>
    </ComponentStateCard>
  );
};

const ModalStates: React.FC = () => (
  <ComponentStateList title="Modale">
    <ConfirmationExample />
    <MessageExample />
    <OptionsExample />
  </ComponentStateList>
);

const ConfirmationExample: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [answer, setAnswer] = useState<string>();
  const close = (chosenAnswer: string) => {
    setAnswer(chosenAnswer);
    setIsOpen(false);
  };

  return (
    <ComponentStateCard name="modal-confirmation" state="Confirmation : avant « J'ai payé »">
      <div className="flex flex-col items-center gap-tight">
        <Button variant="secondary" onClick={() => setIsOpen(true)}>
          Ouvrir la confirmation
        </Button>
        {answer && <p>Réponse : {answer}</p>}
      </div>
      {isOpen && (
        <ConfirmationModal
          question="Vous avez bien payé ?"
          detail="Après ce clic, votre commande n'est plus modifiable."
          confirmLabel="J'ai payé"
          cancelLabel="Annuler"
          onConfirm={() => close("J'ai payé")}
          onCancel={() => close("Annuler")}
        />
      )}
    </ComponentStateCard>
  );
};

const MessageExample: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [answer, setAnswer] = useState<string>();
  const close = () => {
    setAnswer("Fermer");
    setIsOpen(false);
  };

  return (
    <ComponentStateCard name="modal-message" state="Message : une action pour fermer">
      <div className="flex flex-col items-center gap-tight">
        <Button variant="secondary" onClick={() => setIsOpen(true)}>
          Ouvrir le message
        </Button>
        {answer && <p>Réponse : {answer}</p>}
      </div>
      {isOpen && (
        <MessageModal
          title="Code de session manquant"
          text="Veuillez entrer un code de session."
          closeLabel="Fermer"
          onClose={close}
        />
      )}
    </ComponentStateCard>
  );
};

// Sur cette page, « Ajouter » n'ajoute rien.
const OptionsExample: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ComponentStateCard name="modal-options" state="Les options d'un article">
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        Ouvrir les options
      </Button>
      {isOpen && <OptionsModal item={OPTIONS_SAMPLE_ITEM} onClose={() => setIsOpen(false)} onAddToCart={() => {}} />}
    </ComponentStateCard>
  );
};

const ComponentStateList: React.FC<{
  title: string;
  layout?: keyof typeof STATE_LIST_LAYOUT_CLASSES;
  children: React.ReactNode;
}> = ({ title, layout = "columns", children }) => (
  <div>
    <h3 className="mb-tight font-bold">{title}</h3>
    <ul className={`grid grid-cols-1 gap-between ${STATE_LIST_LAYOUT_CLASSES[layout]}`}>{children}</ul>
  </div>
);

// La carte prend trois lignes de la grille de la liste : les zones des cartes d'une rangée s'alignent.
const ComponentStateCard: React.FC<{
  name: string;
  state: string;
  verticalAlignment?: keyof typeof VERTICAL_ALIGNMENT_CLASSES;
  componentWidth?: keyof typeof COMPONENT_WIDTH_CLASSES;
  demoControl?: React.ReactNode;
  children: React.ReactNode;
}> = ({ name, state, verticalAlignment = "center", componentWidth = "own", demoControl, children }) => (
  <li aria-label={name} className={`row-span-3 grid grid-cols-1 grid-rows-subgrid gap-y-0 ${BLOCK_CLASSES}`}>
    <p className="px-inside pt-inside text-center text-note font-bold">{state}</p>
    <div
      data-testid="component-zone"
      className={`flex flex-col p-inside ${VERTICAL_ALIGNMENT_CLASSES[verticalAlignment]}`}
    >
      <div data-testid="component-wrapper" className={COMPONENT_WIDTH_CLASSES[componentWidth]}>
        {children}
      </div>
    </div>
    {demoControl && (
      <div data-testid="demo-zone" className="border-t-line border-ink p-tight text-center">
        {demoControl}
      </div>
    )}
  </li>
);

// Plus petit que `Button` et sans cadre, pour ne pas passer pour une partie du composant montré.
const DemoControl: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className={`text-note underline ${FOCUS_CLASSES}`}>
    {children}
  </button>
);
