import React from "react";
import { useTranslation } from "react-i18next";

/** The session's friterie. Nothing shows while its name is unknown. */
export const FriterieName: React.FC<{ name: string | null }> = ({ name }) => {
  const { t } = useTranslation();

  return name === null ? null : <p className="font-medium">{t("start.friterie.name", { name })}</p>;
};
