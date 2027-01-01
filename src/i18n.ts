import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./locales/en";
import { fr } from "./locales/fr";

export const LANGUAGES = ["en", "fr"] as const;

export type Language = (typeof LANGUAGES)[number];

// The locale Intl uses to write numbers and dates in each language.
export const FORMAT_LOCALES: Record<Language, string> = { en: "en-IE", fr: "fr-BE" };

const CHOSEN_LANGUAGE_STORAGE_KEY = "onlyfries.language";

const isLanguage = (value: string | null): value is Language => LANGUAGES.includes(value as Language);

const getStartLanguage = (): Language => {
  const chosenLanguage = localStorage.getItem(CHOSEN_LANGUAGE_STORAGE_KEY);
  if (isLanguage(chosenLanguage)) {
    return chosenLanguage;
  }

  return navigator.language.startsWith("fr") ? "fr" : "en";
};

type Texts = { [key: string]: string | Texts };

// French puts a space before ":", "!", "?", ";" and inside « ». A line must not break there.
const withUnbreakableSpaces = (texts: Texts): Texts => {
  const textsByKey = Object.entries(texts).map(([key, textOrSection]) => [
    key,
    typeof textOrSection === "string"
      ? textOrSection.replace(/ (?=[:!?;»])|(?<=«) /g, "\u00a0")
      : withUnbreakableSpaces(textOrSection),
  ]);

  return Object.fromEntries(textsByKey);
};

// index.html holds the French title and description until the app starts.
const showDocumentTexts = () => {
  document.title = i18n.t("errors.document.title");
  // The tests that render a component have no description tag in their page.
  document.querySelector('meta[name="description"]')?.setAttribute("content", i18n.t("errors.document.description"));
};

i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
  showDocumentTexts();
});

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: withUnbreakableSpaces(fr) } },
  lng: getStartLanguage(),
  // React already escapes every text it shows.
  interpolation: { escapeValue: false },
});

// The app only ever sets one of its own languages.
export const getLanguage = (): Language => i18n.language as Language;

export const chooseLanguage = (language: Language): void => {
  localStorage.setItem(CHOSEN_LANGUAGE_STORAGE_KEY, language);
  i18n.changeLanguage(language);
};

export { i18n };
