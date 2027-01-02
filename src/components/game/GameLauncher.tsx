import React, { useEffect, useRef, useState } from "react";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { LazyGameWindow } from "./LazyGameWindow";
import { SessionPodium } from "./SessionPodium";
import { useTranslation } from "react-i18next";

export const GameLauncher: React.FC<{ sessionCode: string }> = ({ sessionCode }) => {
  const { t } = useTranslation();
  const canPlay = useCanPlayGame();
  const [isOpen, setIsOpen] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);

  // Dans certains navigateurs, un clic ne donne pas le focus au bouton : à la fermeture, le focus lui est donc donné ici.
  useEffect(() => {
    if (!isOpen) {
      openButtonRef.current?.focus();
    }
  }, [isOpen]);

  // Une partie ouverte continue quand la fenêtre du navigateur rétrécit.
  if (!canPlay && !isOpen) {
    return null;
  }

  const open = (event: React.MouseEvent<HTMLButtonElement>) => {
    openButtonRef.current = event.currentTarget;
    setIsOpen(true);
  };

  return (
    <div className={`space-y-tight p-inside ${BLOCK_CLASSES}`}>
      <h2 className="font-display text-heading">{t("game.launcher.title")}</h2>
      <p>{t("game.launcher.intro")}</p>
      <SessionPodium sessionCode={sessionCode} isGameOpen={isOpen} />
      <Button onClick={open}>
        {t("game.launcher.play")}
      </Button>
      {isOpen && <LazyGameWindow sessionCode={sessionCode} onClose={() => setIsOpen(false)} />}
    </div>
  );
};
