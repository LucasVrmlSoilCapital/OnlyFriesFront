import React from "react";
import { useTranslation } from "react-i18next";
import { Fry } from "./Fry";

const FRY_TILT_AND_DELAY_CLASSES = [
  "-rotate-6",
  "motion-safe:[animation-delay:150ms]",
  "rotate-6 motion-safe:[animation-delay:300ms]",
];

// For a whole page that loads. Inside a button, use LoadingSpinner.
export const FriesLoader: React.FC = () => {
  const { t } = useTranslation();

  return (
    // The height leaves the fries room to jump.
    <span role="status" aria-label={t("common.loading")} className="inline-flex h-12 items-end gap-tight">
      {FRY_TILT_AND_DELAY_CLASSES.map((tiltAndDelayClasses) => (
        <Fry
          key={tiltAndDelayClasses}
          className={`h-9 w-3.5 motion-safe:animate-fry-jump ${tiltAndDelayClasses}`}
        />
      ))}
      <span className="sr-only">{t("common.loading")}</span>
    </span>
  );
};
