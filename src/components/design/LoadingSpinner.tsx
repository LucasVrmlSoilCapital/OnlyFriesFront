import React from "react";
import { useTranslation } from "react-i18next";

// The border takes the color of the surrounding text: the spinner stays visible inside a button.
export const LoadingSpinner: React.FC = () => {
  const { t } = useTranslation();

  return (
    <span
      role="status"
      aria-label={t("common.loading")}
      className="inline-block h-between w-between shrink-0 animate-spin rounded-full border-line border-current border-r-transparent"
    >
      <span className="sr-only">{t("common.loading")}</span>
    </span>
  );
};
