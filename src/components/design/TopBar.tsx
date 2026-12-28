import React, { useRef, useState } from "react";
import { cva } from "class-variance-authority";
import { AccountButton, type AccountButtonProps } from "./AccountButton";
import { BLOCK_CLASSES } from "./blockClasses";
import { FOCUS_CLASSES } from "./focusClasses";
import { STICKER_CLASSES } from "./stickerClasses";

const STICKER_DURATION_MS = 1500;

const brandNameVariants = cva("font-display text-heading", {
  variants: {
    onPhone: {
      shown: "",
      hidden: "sr-only sm:not-sr-only",
    },
  },
});

interface SessionInBar {
  code: string;
  onCopy: () => Promise<void> | void;
  isLinkInitiallyCopied?: boolean;
}

interface TopBarProps {
  onGoToStartPage: () => void;
  person?: AccountButtonProps;
  session?: SessionInBar;
}

export const TopBar: React.FC<TopBarProps> = ({ person, session, onGoToStartPage }) => (
  <div className="font-body text-body text-ink">
    <header className="flex items-center gap-tight border-b-line border-ink bg-awning px-inside py-inside sm:px-edge">
      <Brand hasSession={Boolean(session)} onClick={onGoToStartPage} />
      {session && <SessionBlock {...session} />}
      {person && <AccountButton {...person} />}
    </header>
    <div aria-hidden="true" data-testid="awning-trim" className="h-6 bg-awning-trim bg-repeat-x"></div>
  </div>
);

// Sur téléphone, le code de la session prend la place du nom, qui reste lu par un lecteur d'écran.
const Brand: React.FC<{ hasSession: boolean; onClick: () => void }> = ({ hasSession, onClick }) => (
  <button type="button" onClick={onClick} className={`flex items-center gap-tight self-stretch px-tight ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}>
    <img src="/mascot/rest.svg" alt="" data-testid="top-bar-mascot" className="h-11 w-11" />
    <span className={brandNameVariants({ onPhone: hasSession ? "hidden" : "shown" })}>OnlyFries</span>
  </button>
);

const SessionBlock: React.FC<SessionInBar> = ({ code, onCopy, isLinkInitiallyCopied = false }) => {
  const [isStickerShown, setIsStickerShown] = useState(isLinkInitiallyCopied);
  const stickerTimer = useRef<number>(undefined);

  const handleCopy = async () => {
    try {
      await onCopy();
    } catch (error) {
      console.error("Erreur lors de la copie:", error);
      return;
    }

    setIsStickerShown(true);
    // Un nouveau clic relance le délai.
    window.clearTimeout(stickerTimer.current);
    stickerTimer.current = window.setTimeout(() => setIsStickerShown(false), STICKER_DURATION_MS);
  };

  return (
    <div className="flex">
      <button
        type="button"
        aria-label={`Copier le lien de la session ${code}`}
        onClick={handleCopy}
        className={`relative flex rounded-block ${FOCUS_CLASSES}`}
      >
        <span className={`flex items-center gap-tight px-inside text-left ${BLOCK_CLASSES}`}>
          <span className="flex flex-col">
            <span className="text-note">Session</span>
            <span className="font-display">{code}</span>
          </span>
          <CopyIcon />
        </span>
        {isStickerShown && <CopiedSticker />}
      </button>
      {/* La zone reste dans la page : un lecteur d'écran n'annonce que ce qui change dans une zone déjà là. */}
      <span role="status" className="sr-only">
        {isStickerShown ? "Copié" : ""}
      </span>
    </div>
  );
};

const CopyIcon: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" />
  </svg>
);

// Posée de travers sur le coin du bloc. Cachée au lecteur d'écran, qui entend « Copié » par la zone voisine.
const CopiedSticker: React.FC = () => (
  <span aria-hidden="true" className={`absolute -bottom-3 -right-4 whitespace-nowrap shadow-hard-sm ${STICKER_CLASSES}`}>
    Copié !
  </span>
);
