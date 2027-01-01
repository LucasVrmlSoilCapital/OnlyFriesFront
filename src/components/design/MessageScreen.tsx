import React from "react";
import { useTranslation } from "react-i18next";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { YELLOW_SCREEN_CLASSES } from "./yellowScreenClasses";

interface MessageScreenProps {
  mascot: React.ReactNode;
  title: string;
  text: string;
  onGoToStartPage: () => void;
}

export const MessageScreen: React.FC<MessageScreenProps> = ({ mascot, title, text, onGoToStartPage }) => {
  const { t } = useTranslation();

  return (
    <div data-testid="message-screen" className={`font-body text-body text-ink ${YELLOW_SCREEN_CLASSES}`}>
      <div className={`w-full max-w-md space-y-between p-between text-center ${BLOCK_CLASSES}`}>
        {mascot}
        <div className="space-y-tight">
          <h1 className="break-words font-display text-title">{title}</h1>
          <p>{text}</p>
        </div>
        <Button onClick={onGoToStartPage}>{t("common.backToStartPage")}</Button>
      </div>
    </div>
  );
};
