import React from "react";
import { useTranslation } from "react-i18next";
import { Banner } from "../design";

export const SessionLoadFailureBanner: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Banner variant="alert" tag={t("common.errorTag")}>
      {t("session.loadFailure")}
    </Banner>
  );
};
