import React, { useRef, useState } from "react";
import { cva } from "class-variance-authority";
import { AccountButton, type AccountButtonProps } from "./AccountButton";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { FOCUS_CLASSES } from "./focusClasses";

const COPIED_LABEL_DURATION_MS = 2000;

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
      {session && <SessionCode {...session} />}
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

const SessionCode: React.FC<SessionInBar> = ({ code, onCopy, isLinkInitiallyCopied = false }) => {
  const [isLinkCopied, setIsLinkCopied] = useState(isLinkInitiallyCopied);
  const labelResetTimer = useRef<number>(undefined);

  const handleCopy = async () => {
    try {
      await onCopy();
    } catch (error) {
      console.error("Erreur lors de la copie:", error);
      return;
    }

    setIsLinkCopied(true);
    // Un nouveau clic relance les 2 secondes.
    window.clearTimeout(labelResetTimer.current);
    labelResetTimer.current = window.setTimeout(() => setIsLinkCopied(false), COPIED_LABEL_DURATION_MS);
  };

  return (
    <div className="flex items-stretch gap-tight">
      <p className={`flex flex-col justify-center px-inside ${BLOCK_CLASSES}`}>
        <span className="text-note">Session</span>
        <span className="font-display">{code}</span>
      </p>
      <Button variant="secondary" onClick={handleCopy}>
        {isLinkCopied ? "Copié" : "Copier"}
      </Button>
    </div>
  );
};
