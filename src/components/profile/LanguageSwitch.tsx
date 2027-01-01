import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { chooseLanguage, getLanguage, LANGUAGES, type Language } from "../../i18n";
import { Button } from "../design";

// A person looks for their language under its own name, whatever the language of the app.
// eslint-disable-next-line local/no-untranslated-text -- each language's name is written in that language
const LANGUAGE_NAMES: Record<Language, string> = { en: "English", fr: "Français" };

export const LanguageSwitch: React.FC = () => {
  const { t } = useTranslation();
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col items-start gap-tight self-stretch">
      <span id={labelId} className="font-medium">
        {t("profile.language")}
      </span>
      <div className="flex gap-tight">
        {LANGUAGES.map((language) => {
          const isCurrent = language === getLanguage();
          return (
            <Button key={language} variant={isCurrent ? "main" : "secondary"} aria-pressed={isCurrent} onClick={() => chooseLanguage(language)}>
              {LANGUAGE_NAMES[language]}
            </Button>
          );
        })}
      </div>
    </div>
  );
};
