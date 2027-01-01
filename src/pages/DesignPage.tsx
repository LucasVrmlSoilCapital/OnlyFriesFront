import React, { useRef, useState } from "react";
import type { ParseKeys } from "i18next";
import { Trans, useTranslation } from "react-i18next";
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
import { getLanguage, i18n } from "../i18n";
import { MenuItemT } from "../types/menu";

// Classes are written in full: Tailwind does not generate a class put together at runtime.
const COLOR_TOKENS: { name: keyof typeof colors; roleKey: ParseKeys; swatchClass: string }[] = [
  { name: "page", roleKey: "design.colors.role.page", swatchClass: "bg-page" },
  { name: "ink", roleKey: "design.colors.role.ink", swatchClass: "bg-ink" },
  { name: "block", roleKey: "design.colors.role.block", swatchClass: "bg-block" },
  { name: "paper", roleKey: "design.colors.role.paper", swatchClass: "bg-paper" },
  { name: "action", roleKey: "design.colors.role.action", swatchClass: "bg-action" },
  { name: "alert", roleKey: "design.colors.role.alert", swatchClass: "bg-alert" },
  { name: "ok", roleKey: "design.colors.role.ok", swatchClass: "bg-ok" },
  { name: "disabled", roleKey: "design.colors.role.disabled", swatchClass: "bg-disabled" },
  { name: "disabled-ink", roleKey: "design.colors.role.disabledInk", swatchClass: "bg-disabled-ink" },
  { name: "fry", roleKey: "design.colors.role.fry", swatchClass: "bg-fry" },
];

const FONT_TOKENS: {
  name: string;
  familyAndWeights: string;
  roleKey: ParseKeys;
  samples: { textKey: ParseKeys; sampleClass: string }[];
}[] = [
  {
    name: "display",
    // eslint-disable-next-line local/no-untranslated-text -- a font's own name
    familyAndWeights: "Lilita One 400",
    roleKey: "design.fonts.role.display",
    samples: [{ textKey: "design.fonts.sample.display", sampleClass: "font-display text-title" }],
  },
  {
    name: "body",
    // eslint-disable-next-line local/no-untranslated-text -- a font's own name
    familyAndWeights: "Rubik 400, 500, 700",
    roleKey: "design.fonts.role.body",
    samples: [
      { textKey: "design.fonts.sample.orderRule", sampleClass: "font-body" },
      { textKey: "design.fonts.sample.orderOptions", sampleClass: "font-body font-medium" },
      { textKey: "start.closedConfirmation.title", sampleClass: "font-body font-bold" },
    ],
  },
  {
    name: "till",
    familyAndWeights: "IBM Plex Mono 400, 500",
    roleKey: "design.fonts.role.till",
    samples: [
      { textKey: "design.fonts.sample.receiptLine", sampleClass: "font-till" },
      { textKey: "design.fonts.sample.receiptTotal", sampleClass: "font-till font-medium" },
    ],
  },
];

const SHAPE_TOKENS: { name: string; roleKey: ParseKeys; sampleClass: string }[] = [
  { name: "border-line", roleKey: "design.shapes.role.outline", sampleClass: "" },
  { name: "shadow-hard", roleKey: "design.shapes.role.blockShadow", sampleClass: "shadow-hard" },
  { name: "shadow-hard-sm", roleKey: "design.shapes.role.controlShadow", sampleClass: "shadow-hard-sm" },
  { name: "rounded-block", roleKey: "design.shapes.role.blockRadius", sampleClass: "rounded-block" },
  { name: "rounded-sticker", roleKey: "design.shapes.role.stickerRadius", sampleClass: "rounded-sticker" },
];

const WHITE_TEXT_SAMPLES = [
  { name: "action", sampleClass: "bg-action" },
  { name: "alert", sampleClass: "bg-alert" },
  { name: "ok", sampleClass: "bg-ok" },
];

const SPACING_TOKENS: { name: keyof typeof spacing.steps; roleKey: ParseKeys; barClass: string }[] = [
  { name: "tight", roleKey: "design.spacing.role.tight", barClass: "w-tight" },
  { name: "inside", roleKey: "design.spacing.role.inside", barClass: "w-inside" },
  { name: "between", roleKey: "design.spacing.role.between", barClass: "w-between" },
  { name: "edge", roleKey: "design.spacing.role.edge", barClass: "w-edge" },
  { name: "section", roleKey: "design.spacing.role.section", barClass: "w-section" },
];

const TEXT_SIZE_TOKENS: { name: keyof typeof textSizes; roleKey: ParseKeys; sampleClass: string }[] = [
  { name: "figure", roleKey: "design.textSizes.role.figure", sampleClass: "font-display text-figure" },
  { name: "title", roleKey: "design.textSizes.role.title", sampleClass: "font-display text-title" },
  { name: "heading", roleKey: "design.textSizes.role.heading", sampleClass: "font-display text-heading" },
  { name: "body", roleKey: "design.textSizes.role.body", sampleClass: "text-body" },
  { name: "note", roleKey: "design.textSizes.role.note", sampleClass: "text-note" },
];

const MASCOT_VERSIONS: { name: string; situationKey: ParseKeys }[] = [
  { name: "rest", situationKey: "design.mascot.situation.rest" },
  { name: "welcome", situationKey: "design.mascot.situation.welcome" },
  { name: "hungry", situationKey: "design.mascot.situation.hungry" },
  { name: "to-pay", situationKey: "design.mascot.situation.toPay" },
  { name: "hug", situationKey: "design.mascot.situation.hug" },
  { name: "sad", situationKey: "design.mascot.situation.sad" },
  { name: "asleep", situationKey: "design.mascot.situation.asleep" },
  { name: "lost", situationKey: "design.mascot.situation.lost" },
  { name: "carrying", situationKey: "design.mascot.situation.carrying" },
];

const PROFILE_PICTURE_COMBINATIONS: { nameKey: ParseKeys; accessoryIds: AccessoryId[] }[] = [
  { nameKey: "design.profilePicture.combination.fryCook", accessoryIds: ["paper-hat", "moustache", "awning-background"] },
  { nameKey: "design.profilePicture.combination.fryKing", accessoryIds: ["crown", "beard", "red-background"] },
  { nameKey: "design.profilePicture.combination.diver", accessoryIds: ["ketchup-splash", "diving-mask", "bubble-gum", "green-background"] },
  { nameKey: "design.profilePicture.combination.star", accessoryIds: ["belgian-flag", "sunglasses", "fry-in-mouth", "yellow-background"] },
];

const RECEIPT_SAMPLE_LINES: { id: string; quantity: number; nameKey: ParseKeys; optionsKey?: ParseKeys; linePrice: number }[] = [
  { id: "cornet", quantity: 1, nameKey: "design.sampleMenu.largeCone", optionsKey: "design.sampleMenu.noSalt", linePrice: 3.3 },
  { id: "burger", quantity: 1, nameKey: "design.sampleMenu.chickenBurger", optionsKey: "design.sampleMenu.chickenBurgerOptions", linePrice: 10 },
  { id: "brochette", quantity: 2, nameKey: "design.sampleMenu.skewer", linePrice: 9 },
];

const CATEGORY_SAMPLES: { id: string; nameKey: ParseKeys }[] = [
  { id: "fries", nameKey: "design.sampleMenu.fries" },
  { id: "snacks", nameKey: "design.sampleMenu.snacks" },
  { id: "sauces", nameKey: "design.sampleMenu.sauces" },
];

const PERSON_WITHOUT_NAME = { email: "camille.dupont@example.com", accessoryIds: [], onOpenProfile: () => {}, onSignOut: () => {} };
// eslint-disable-next-line local/no-untranslated-text -- a made-up person's name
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
  const { t } = useTranslation();

  // The negative margin takes the yellow background behind the scalloped edge of the top bar.
  return (
    <main className="-mt-6 flex-1 bg-page px-edge pt-6 pb-section text-left font-body text-body text-ink">
      <div className="mx-auto max-w-4xl space-y-section pt-section">
        <h1 className="font-display text-title uppercase">{t("design.title")}</h1>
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

const ColorSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.colors.title")}>
      <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
        {COLOR_TOKENS.map(({ name, roleKey, swatchClass }) => (
          <li
            key={name}
            aria-label={name}
            className={`overflow-hidden ${BLOCK_CLASSES}`}
          >
            <div className={`h-16 border-b-line border-ink ${swatchClass}`}></div>
            <div className="space-y-tight p-inside">
              <p className="font-bold">{name}</p>
              <p className="text-note">{t(roleKey)}</p>
              <p className="text-note font-medium">{colors[name]}</p>
            </div>
          </li>
        ))}
      </ul>
    </DesignSection>
  );
};

const DesignSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h2 className="mb-between font-display text-heading uppercase">{title}</h2>
    {children}
  </section>
);

const ColorRuleSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.colorRules.title")}>
      <div className="space-y-tight">
        <p>{t("design.colorRules.whiteText")}</p>
        <p>{t("design.colorRules.neverAsText")}</p>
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
};

const FontSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.fonts.title")}>
      <ul className="space-y-between">
        {FONT_TOKENS.map(({ name, familyAndWeights, roleKey, samples }) => (
          <li key={name} aria-label={name} className={`p-inside ${BLOCK_CLASSES}`}>
            <p className="text-note">
              <Trans
                t={t}
                i18nKey="design.fonts.line"
                values={{ name, familyAndWeights, role: t(roleKey) }}
                components={{ bold: <span className="font-bold" /> }}
              />
            </p>
            <FontSamples samples={samples} />
          </li>
        ))}
      </ul>
    </DesignSection>
  );
};

const FontSamples: React.FC<{ samples: { textKey: ParseKeys; sampleClass: string }[] }> = ({ samples }) => {
  const { t } = useTranslation();

  return (
    <>
      {samples.map(({ textKey, sampleClass }) => (
        <p key={textKey} className={`mt-tight ${sampleClass}`}>
          {t(textKey)}
        </p>
      ))}
    </>
  );
};

const ShapeSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.shapes.title")}>
      <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
        {SHAPE_TOKENS.map(({ name, roleKey, sampleClass }) => (
          <li key={name} aria-label={name}>
            <div className={`h-16 border-line border-ink bg-block ${sampleClass}`}></div>
            <div className="mt-tight space-y-tight">
              <p className="font-bold">{name}</p>
              <p className="text-note">{t(roleKey)}</p>
            </div>
          </li>
        ))}
      </ul>
    </DesignSection>
  );
};

const SpacingAndTextSizeSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.spacingAndTextSizes.title")}>
      <div className="space-y-between">
        <SpacingList />
        <TextSizeList />
      </div>
    </DesignSection>
  );
};

const SpacingList: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ul className={`space-y-between p-inside ${BLOCK_CLASSES}`}>
      {SPACING_TOKENS.map(({ name, roleKey, barClass }) => (
        <li key={name} aria-label={name} className="space-y-tight">
          <p className="text-note">
            <Trans
              t={t}
              i18nKey="design.spacing.line"
              values={{ name, value: getSpacingValue(name), role: t(roleKey) }}
              components={{ bold: <span className="font-bold" /> }}
            />
          </p>
          <div className={`h-inside bg-ink ${barClass}`}></div>
        </li>
      ))}
    </ul>
  );
};

const getSpacingValue = (name: keyof typeof spacing.steps) => {
  if (name === "edge") {
    return i18n.t("design.spacing.valueWithPhoneSize", { size: spacing.steps.edge, phoneSize: spacing.edgeOnPhone });
  }

  return spacing.steps[name];
};

const TextSizeList: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ul className={`space-y-between p-inside ${BLOCK_CLASSES}`}>
      {TEXT_SIZE_TOKENS.map(({ name, roleKey, sampleClass }) => (
        // eslint-disable-next-line local/no-untranslated-text -- the code name of the text size
        <li key={name} aria-label={`text-${name}`} className="space-y-tight">
          <p className="text-note">
            <Trans
              t={t}
              i18nKey="design.textSizes.line"
              values={{ name, size: textSizes[name].size, lineHeight: textSizes[name].lineHeight, role: t(roleKey) }}
              components={{ bold: <span className="font-bold" /> }}
            />
          </p>
          <p className={sampleClass}>{t("design.textSizes.sample")}</p>
        </li>
      ))}
    </ul>
  );
};

const MascotSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.mascot.title")}>
      <p className="mb-between">{t("design.mascot.neverOnInk")}</p>
      <ul className="grid grid-cols-2 gap-between sm:grid-cols-3">
        {MASCOT_VERSIONS.map(({ name, situationKey }) => (
          // eslint-disable-next-line local/no-untranslated-text -- the file name of the mascot
          <li key={name} aria-label={`mascot-${name}`}>
            <img src={`/mascot/${name}.svg`} alt={t("design.mascot.imageAlt", { name })} className="mx-auto h-40" />
            <div className="mt-tight space-y-tight">
              <p className="font-bold">{name}</p>
              <p className="text-note">{t(situationKey)}</p>
            </div>
          </li>
        ))}
      </ul>
    </DesignSection>
  );
};

const ProfilePictureSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.profilePicture.title")}>
      <div className="space-y-between">
        <ComponentStateList title={t("design.profilePicture.noAccessory")}>
          <ProfilePictureCard name="picture-plain" state={t("design.profilePicture.headAlone")} accessoryIds={[]} />
        </ComponentStateList>
        {ACCESSORY_GROUPS.map((group) => (
          <ComponentStateList key={group.id} title={t(group.nameKey)}>
            {group.accessories.map(({ id, nameKey }) => (
              <ProfilePictureCard key={id} name={`picture-${id}`} state={t(nameKey)} accessoryIds={[id]} />
            ))}
          </ComponentStateList>
        ))}
        <ComponentStateList title={t("design.profilePicture.together")}>
          {PROFILE_PICTURE_COMBINATIONS.map(({ nameKey, accessoryIds }, combinationIndex) => (
            <ProfilePictureCard key={nameKey} name={`picture-combination-${combinationIndex + 1}`} state={t(nameKey)} accessoryIds={accessoryIds} />
          ))}
        </ComponentStateList>
      </div>
    </DesignSection>
  );
};

// The picture at its size in the top bar, then large.
const ProfilePictureCard: React.FC<{ name: string; state: string; accessoryIds: AccessoryId[] }> = ({ name, state, accessoryIds }) => {
  const { t } = useTranslation();
  const label = t("design.profilePicture.label", { state });

  return (
    <ComponentStateCard name={name} state={state}>
      <div className="flex items-center gap-between">
        <ProfilePicture accessoryIds={accessoryIds} label={label} className="h-10 w-10" />
        <ProfilePicture accessoryIds={accessoryIds} label={label} className="h-40 w-40" />
      </div>
    </ComponentStateCard>
  );
};

const ComponentSection: React.FC = () => {
  const { t } = useTranslation();

  return (
    <DesignSection title={t("design.components.title")}>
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
        <ComponentStateList title={t("design.loading.title")}>
          <ComponentStateCard name="loading-spinner" state={t("design.loading.spinner")}>
            <LoadingSpinner />
          </ComponentStateCard>
          <ComponentStateCard name="fries-loader" state={t("design.loading.page")}>
            <FriesLoader />
          </ComponentStateCard>
        </ComponentStateList>
      </div>
    </DesignSection>
  );
};

const ButtonStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.button.title")}>
      <ComponentStateCard name="button-main" state={t("design.button.mainNormal")}>
        <Button>{t("start.createSession.submit")}</Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-main-disabled" state={t("design.button.mainDisabled")}>
        <Button disabled>{t("start.createSession.submit")}</Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-main-busy" state={t("design.button.mainBusy")}>
        <Button busy>{t("start.createSession.submit")}</Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-secondary" state={t("design.button.secondaryNormal")}>
        <Button variant="secondary">{t("design.button.joinSample")}</Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-secondary-disabled" state={t("design.button.secondaryDisabled")}>
        <Button variant="secondary" disabled>
          {t("design.button.joinSample")}
        </Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-secondary-busy" state={t("design.button.secondaryBusy")}>
        <Button variant="secondary" busy>
          {t("design.button.joinSample")}
        </Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-round" state={t("design.button.round")}>
        <Button shape="round" aria-label={t("common.tile.add", { name: t("design.sampleMenu.largeCone") })}>
          +
        </Button>
      </ComponentStateCard>
      <ComponentStateCard name="button-link" state={t("design.button.link")}>
        <ButtonLink href="https://app.fritzy.be" target="_blank" rel="noopener noreferrer">
          {t("session.summary.orderOnFritzy")}
        </ButtonLink>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// On this page, the link changes nothing.
const TextLinkStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.link.title")}>
      <ComponentStateCard name="text-link" state={t("design.link.state")}>
        <TextLink onClick={() => {}}>{t("signIn.signInForm.switchToSignUp")}</TextLink>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

const FieldStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.field.title")}>
      <ComponentStateCard name="field" componentWidth="full" verticalAlignment="top" state={t("design.field.normal")}>
        <Field label={t("start.joinSession.codeLabel")} />
      </ComponentStateCard>
      <ComponentStateCard name="field-hint" componentWidth="full" verticalAlignment="top" state={t("design.field.hinted")}>
        <Field label={t("start.joinSession.codeLabel")} hint={t("design.field.hintSample")} />
      </ComponentStateCard>
      <ComponentStateCard name="field-error" componentWidth="full" verticalAlignment="top" state={t("design.field.invalid")}>
        <Field label={t("start.joinSession.codeLabel")} defaultValue="FRITE0" error={t("design.field.errorSample")} />
      </ComponentStateCard>
      <ComponentStateCard name="field-disabled" componentWidth="full" verticalAlignment="top" state={t("design.field.disabled")}>
        <Field label={t("start.joinSession.codeLabel")} defaultValue="VIDE24" disabled />
      </ComponentStateCard>
    </ComponentStateList>
  );
};

const CheckboxStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.checkbox.title")}>
      <ComponentStateCard name="checkbox" state={t("design.checkbox.unchecked")}>
        <Checkbox label={t("start.paidByCompany")} />
      </ComponentStateCard>
      <ComponentStateCard name="checkbox-checked" state={t("design.checkbox.checked")}>
        <Checkbox label={t("start.paidByCompany")} defaultChecked />
      </ComponentStateCard>
    </ComponentStateList>
  );
};

const AnimatedMascotStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.animatedMascots.title")}>
      <WaveExample />
      <ComponentStateCard name="mascot-asleep-animated" state={t("design.animatedMascots.asleep")}>
        <AsleepMascot className="mx-auto h-40" />
      </ComponentStateCard>
      <ComponentStateCard name="mascot-lost-animated" state={t("design.animatedMascots.lost")}>
        <LostMascot className="mx-auto h-40" />
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// The key recreates the mascot at each click: the wave starts over.
const WaveExample: React.FC = () => {
  const { t } = useTranslation();
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="mascot-welcome-animated"
      state={t("design.animatedMascots.welcome")}
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>{t("design.demo.replayAnimation")}</DemoControl>}
    >
      <WelcomeMascot key={replayCount} className="mx-auto h-40" />
    </ComponentStateCard>
  );
};

const FryRainStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.fryRain.title")}>
      <FryRainExample />
    </ComponentStateList>
  );
};

// The key recreates the rain at each click: it starts again from the top.
const FryRainExample: React.FC = () => {
  const { t } = useTranslation();
  const [rainCount, setRainCount] = useState(0);

  return (
    <ComponentStateCard name="fry-rain" state={t("design.fryRain.state")}>
      <Button variant="secondary" onClick={() => setRainCount((count) => count + 1)}>
        {t("design.fryRain.start")}
      </Button>
      {rainCount > 0 && <FryRain key={rainCount} />}
    </ComponentStateCard>
  );
};

const ShakeStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.shake.title")}>
      <ShakeExample />
    </ComponentStateList>
  );
};

// The key recreates the block at each click: the shake starts over.
const ShakeExample: React.FC = () => {
  const { t } = useTranslation();
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="block-shake"
      state={t("design.shake.state")}
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>{t("design.demo.replayAnimation")}</DemoControl>}
    >
      <p key={replayCount} className={`p-between ${BLOCK_CLASSES} ${SHAKE_CLASSES}`}>
        {t("design.shake.blockSample")}
      </p>
    </ComponentStateCard>
  );
};

// On this page, the button back to the start page leads nowhere.
const MessageScreenStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.messageScreen.title")} layout="rows">
      <ComponentStateCard name="message-screen" componentWidth="full" state={t("design.messageScreen.state")}>
        {/* This space makes up for the screen's negative margin: without it, the screen overflows the top of the card. */}
        <div className="pt-6">
          <MessageScreen
            mascot={<img src="/mascot/sad.svg" alt={t("errors.tooLate.sadMascot")} className="mx-auto h-40" />}
            title={t("errors.tooLate.title")}
            text={t("errors.tooLate.ownerClosed", { ownerName: NAMED_PERSON.fullName })}
            onGoToStartPage={() => {}}
          />
        </div>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

const BadgeStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.badge.title")}>
      <ComponentStateCard name="badge-ok" state={t("design.badge.ok")}>
        <Badge variant="ok">{t("design.badge.paidSample")}</Badge>
      </ComponentStateCard>
      <ComponentStateCard name="badge-alert" state={t("design.badge.alert")}>
        <Badge variant="alert">{t("design.badge.unpaidSample")}</Badge>
      </ComponentStateCard>
      <ComponentStateCard name="badge-neutral" state={t("design.badge.neutral")}>
        <Badge variant="neutral">{t("design.badge.waitingSample")}</Badge>
      </ComponentStateCard>
      <ComponentStateCard name="badge-empty" state={t("design.badge.empty")}>
        <Badge variant="empty">{t("design.badge.emptySample")}</Badge>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

const BannerStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.banner.title")} layout="rows">
      <ComponentStateCard name="banner-alert" componentWidth="full" state={t("design.banner.alert")}>
        <Banner variant="alert" tag={t("common.closedTag")}>
          {t("start.closed.reopening", { day: t("design.banner.reopeningDaySample"), hours: 11, minutes: "30" })}
        </Banner>
      </ComponentStateCard>
      <ComponentStateCard name="banner-neutral" componentWidth="full" state={t("design.banner.neutral")}>
        <Banner variant="neutral" tag={t("common.infoTag")}>
          {t("design.banner.ordersLeaveSample")}
        </Banner>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// The page is public: the person and the code are examples. The session block copies nothing,
// "My profile" opens nothing, "Sign out" signs nobody out and the mascot leads nowhere.
const TopBarStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.topBar.title")} layout="rows">
      <SessionCopyExample />
      <ComponentStateCard name="top-bar-no-session" componentWidth="full" state={t("design.topBar.noSession")}>
        <TopBar person={PERSON_WITHOUT_NAME} onGoToStartPage={() => {}} />
      </ComponentStateCard>
      <ComponentStateCard name="top-bar-copied" componentWidth="full" state={t("design.topBar.copied")}>
        <TopBar
          person={NAMED_PERSON}
          session={{ code: "FRITE7", onCopy: () => {}, isLinkInitiallyCopied: true }}
          onGoToStartPage={() => {}}
        />
      </ComponentStateCard>
      <ComponentStateCard name="top-bar-account-open" componentWidth="full" state={t("design.topBar.accountOpen")}>
        {/* The margin leaves room for the block, which overflows below the bar. */}
        <div className="pb-48">
          <TopBar person={{ ...NAMED_PERSON, isBlockInitiallyOpen: true }} onGoToStartPage={() => {}} />
        </div>
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// The button clicks the session block: the animation replayed is that of a real click.
const SessionCopyExample: React.FC = () => {
  const { t } = useTranslation();
  const sessionCode = "FRITE7";
  const exampleRef = useRef<HTMLDivElement>(null);
  const replayCopy = () => exampleRef.current?.querySelector<HTMLButtonElement>(`[aria-label="${getCopyLinkButtonName(sessionCode)}"]`)?.click();

  return (
    <ComponentStateCard
      name="top-bar-session"
      componentWidth="full"
      state={t("design.topBar.withSession")}
      demoControl={<DemoControl onClick={replayCopy}>{t("design.demo.replayAnimation")}</DemoControl>}
    >
      <div ref={exampleRef}>
        <TopBar person={NAMED_PERSON} session={{ code: sessionCode, onCopy: () => {} }} onGoToStartPage={() => {}} />
      </div>
    </ComponentStateCard>
  );
};

// On this page, a click on a category changes nothing.
const CategoryChipsStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.categories.title")} layout="rows">
      <ComponentStateCard name="category-chips" state={t("design.categories.state")}>
        <CategoryChips categories={CATEGORY_SAMPLES.map(({ id, nameKey }) => ({ id, name: t(nameKey) }))} selectedCategoryId="fries" onSelect={() => {}} />
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// On this page, the add button adds nothing.
const TileStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.tile.title")}>
      <ComponentStateCard name="tile-picture" componentWidth="full" verticalAlignment="top" state={t("design.tile.picture")}>
        <Tile name={t("design.sampleMenu.largeCone")} price={3.3} imageUrl="/food-cornet.webp" onAdd={() => {}} />
      </ComponentStateCard>
      <ComponentStateCard name="tile-no-picture" componentWidth="full" verticalAlignment="top" state={t("design.tile.noPicture")}>
        <Tile name={t("design.sampleMenu.fricadelle")} price={2.2} onAdd={() => {}} />
      </ComponentStateCard>
      <ComponentStateCard name="tile-options" componentWidth="full" verticalAlignment="top" state={t("design.tile.options")}>
        <Tile name={t("design.sampleMenu.mitraillette")} options={t("design.tile.optionsSample")} price={4.5} onAdd={() => {}} />
      </ComponentStateCard>
    </ComponentStateList>
  );
};

// On this page, "×" removes nothing.
const ReceiptStates: React.FC = () => {
  const { t } = useTranslation();
  const sampleLines = useReceiptSampleLines();

  return (
    <ComponentStateList title={t("design.receipt.title")}>
      <ComponentStateCard name="receipt-filled" componentWidth="full" state={t("design.receipt.filled")} verticalAlignment="top">
        <Receipt title={t("order.cart.title")} lines={sampleLines} serviceFee={0.1} total={22.4} onRemoveLine={() => {}} />
      </ComponentStateCard>
      <ComponentStateCard name="receipt-empty" componentWidth="full" state={t("design.receipt.empty")} verticalAlignment="top">
        <Receipt title={t("order.cart.title")} lines={[]} serviceFee={0} total={0} onRemoveLine={() => {}} />
      </ComponentStateCard>
      <ComponentStateCard name="receipt-empty-action" componentWidth="full" state={t("design.receipt.emptyWithAction")} verticalAlignment="top">
        <Receipt
          title={t("order.cart.title")}
          lines={[]}
          serviceFee={0}
          total={0}
          emptyContent={<Button variant="secondary">{t("order.lastOrder.take")}</Button>}
        />
      </ComponentStateCard>
      <ReceiptBounceExample />
    </ComponentStateList>
  );
};

const useReceiptSampleLines = () => {
  const { t } = useTranslation();

  return RECEIPT_SAMPLE_LINES.map(({ nameKey, optionsKey, ...line }) => ({
    ...line,
    name: t(nameKey),
    options: optionsKey && t(optionsKey),
  }));
};

// The button adds the second line again: the bounce replayed is that of a real addition.
const ReceiptBounceExample: React.FC = () => {
  const { t } = useTranslation();
  const [addRank, setAddRank] = useState(0);
  const [firstLine, secondLine] = useReceiptSampleLines();
  const addedLine = { ...secondLine, addRank };
  const { isLineBouncing } = useAddBounce([addedLine]);
  const lines = [firstLine, { ...addedLine, isBouncing: isLineBouncing(addedLine) }];

  return (
    <ComponentStateCard
      name="receipt-bounce"
      componentWidth="full"
      state={t("design.receipt.bounce")}
      verticalAlignment="top"
      demoControl={<DemoControl onClick={() => setAddRank((rank) => rank + 1)}>{t("design.receipt.replayBounce")}</DemoControl>}
    >
      <Receipt title={t("order.cart.title")} lines={lines} serviceFee={0.1} total={13.4} onRemoveLine={() => {}} />
    </ComponentStateCard>
  );
};

const PaidReceiptStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.paidReceipt.title")}>
      <PaidReceiptExample />
    </ComponentStateList>
  );
};

const PaidReceiptExample: React.FC = () => {
  const { t } = useTranslation();
  const sampleLines = useReceiptSampleLines();
  // Stays at 0 while nothing is replayed: the sticker shown from the start does not move.
  const [replayCount, setReplayCount] = useState(0);

  return (
    <ComponentStateCard
      name="receipt-paid"
      componentWidth="full"
      state={t("design.paidReceipt.state")}
      demoControl={<DemoControl onClick={() => setReplayCount((count) => count + 1)}>{t("design.demo.replayAnimation")}</DemoControl>}
    >
      {/* The margin leaves room for the sticker, which sticks out above the receipt. */}
      <div data-testid="receipt-with-sticker" className="relative mt-tight">
        <Receipt title={t("design.paidReceipt.sampleTitle")} personName={NAMED_PERSON.fullName} lines={sampleLines} serviceFee={0.1} total={22.4} />
        {/* The key recreates the sticker at each click: its animation starts over. */}
        <PaidSticker key={replayCount} animation={replayCount > 0 ? "played" : "none"} />
      </div>
    </ComponentStateCard>
  );
};

const ModalStates: React.FC = () => {
  const { t } = useTranslation();

  return (
    <ComponentStateList title={t("design.modal.title")}>
      <ConfirmationExample />
      <MessageExample />
      <OptionsExample />
    </ComponentStateList>
  );
};

const ConfirmationExample: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [answerKey, setAnswerKey] = useState<ParseKeys>();
  const close = (chosenAnswerKey: ParseKeys) => {
    setAnswerKey(chosenAnswerKey);
    setIsOpen(false);
  };

  return (
    <ComponentStateCard name="modal-confirmation" state={t("design.modal.confirmation")}>
      <div className="flex flex-col items-center gap-tight">
        <Button variant="secondary" onClick={() => setIsOpen(true)}>
          {t("design.modal.openConfirmation")}
        </Button>
        {answerKey && <p>{t("design.modal.answer", { answer: t(answerKey) })}</p>}
      </div>
      {isOpen && (
        <ConfirmationModal
          question={t("payment.markAsPaidDialog.question")}
          detail={t("payment.markAsPaidDialog.detail")}
          confirmLabel={t("payment.request.markAsPaid")}
          cancelLabel={t("common.cancel")}
          onConfirm={() => close("payment.request.markAsPaid")}
          onCancel={() => close("common.cancel")}
        />
      )}
    </ComponentStateCard>
  );
};

const MessageExample: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [answerKey, setAnswerKey] = useState<ParseKeys>();
  const close = () => {
    setAnswerKey("common.close");
    setIsOpen(false);
  };

  return (
    <ComponentStateCard name="modal-message" state={t("design.modal.message")}>
      <div className="flex flex-col items-center gap-tight">
        <Button variant="secondary" onClick={() => setIsOpen(true)}>
          {t("design.modal.openMessage")}
        </Button>
        {answerKey && <p>{t("design.modal.answer", { answer: t(answerKey) })}</p>}
      </div>
      {isOpen && (
        <MessageModal
          title={t("design.modal.missingCodeTitleSample")}
          text={t("design.modal.missingCodeTextSample")}
          closeLabel={t("common.close")}
          onClose={close}
        />
      )}
    </ComponentStateCard>
  );
};

// On this page, the add button adds nothing.
const OptionsExample: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ComponentStateCard name="modal-options" state={t("design.modal.options")}>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t("design.modal.openOptions")}
      </Button>
      {isOpen && <OptionsModal item={buildOptionsSampleItem()} onClose={() => setIsOpen(false)} onAddToCart={() => {}} />}
    </ComponentStateCard>
  );
};

// A sample item: a required group with one choice, and a group with two choices at most.
const buildOptionsSampleItem = (): MenuItemT => ({
  id: "mitraillette",
  name: toMenuText(i18n.t("design.sampleMenu.mitraillette")),
  description: toMenuText(i18n.t("design.sampleMenu.mitrailletteDescription")),
  price: { regular: 4.5, discounted: 0 },
  category: { id: "snacks", name: toMenuText(i18n.t("design.sampleMenu.snacks")), shorten: false },
  category_sort: "1",
  sort: "1",
  image: "",
  active: true,
  hidden: false,
  options: [
    {
      id: "sauce",
      restaurant: "friterie",
      name: toMenuText(i18n.t("design.sampleMenu.sauce")),
      type: 1,
      options: [
        { id: 1, name: toMenuText(i18n.t("design.sampleMenu.andalouse")), price: {}, active: true },
        { id: 2, name: toMenuText(i18n.t("design.sampleMenu.algerienne")), price: {}, active: true },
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
      name: toMenuText(i18n.t("design.sampleMenu.extras")),
      type: 1,
      options: [
        { id: 3, name: toMenuText(i18n.t("design.sampleMenu.cheese")), price: { regular: "0.50" }, active: true },
        { id: 4, name: toMenuText(i18n.t("design.sampleMenu.bacon")), price: { regular: "1" }, active: true },
        { id: 5, name: toMenuText(i18n.t("design.sampleMenu.secondMeat")), price: { regular: "2.60" }, active: true },
      ],
      active: true,
      sort: 2,
      max: 2,
      required: false,
      shorten: false,
    },
  ],
});

// A menu text (name or description) holds one text per language. The sample item's texts hold only the language shown.
const toMenuText = (text: string) => ({ [getLanguage()]: text });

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

// Each card spans three rows of the list's grid, so the zones of side-by-side cards line up.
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

// Smaller than `Button` and with no frame, so as not to pass for a part of the component shown.
const DemoControl: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className={`text-note underline ${FOCUS_CLASSES}`}>
    {children}
  </button>
);
