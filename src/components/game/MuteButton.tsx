import React from "react";
import { Button } from "../design";
import { useTranslation } from "react-i18next";

interface MuteButtonProps {
  isMuted: boolean;
  onToggle: () => void;
}

export const MuteButton: React.FC<MuteButtonProps> = ({ isMuted, onToggle }) => {
  const { t } = useTranslation();

  return (
    <Button
      variant="secondary"
      shape="round"
      aria-label={isMuted ? t("game.sound.unmute") : t("game.sound.mute")}
      onClick={onToggle}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 stroke-ink" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path className="fill-ink" d="M3 9h4l6-5v16l-6-5H3Z" />
        <path d={isMuted ? "M17 9l5 6M22 9l-5 6" : "M17 8.5q3 3.5 0 7M20 6q5 6 0 12"} />
      </svg>
    </Button>
  );
};
