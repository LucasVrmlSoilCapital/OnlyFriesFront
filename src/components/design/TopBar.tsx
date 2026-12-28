import React from "react";
import { cva } from "class-variance-authority";
import { Initials } from "./AccountButton";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { FOCUS_CLASSES } from "./focusClasses";

const brandNameVariants = cva("font-display text-heading", {
  variants: {
    onPhone: {
      shown: "",
      hidden: "sr-only sm:not-sr-only",
    },
  },
});

interface TopBarProps {
  onGoToStartPage: () => void;
  fullName?: string;
  email: string;
  session?: { code: string; onCopy: () => void };
}

export const TopBar: React.FC<TopBarProps> = ({ fullName, email, session, onGoToStartPage }) => (
  <div className="font-body text-body text-ink">
    <header className="flex items-center gap-tight border-b-line border-ink bg-awning px-inside py-inside sm:px-edge">
      <Brand hasSession={Boolean(session)} onClick={onGoToStartPage} />
      {session && <SessionCode code={session.code} onCopy={session.onCopy} />}
      <Initials fullName={fullName?.trim()} email={email} />
    </header>
    <div aria-hidden="true" data-testid="awning-trim" className="h-6 bg-awning-trim bg-repeat-x"></div>
  </div>
);

// Sur téléphone, le code de la session prend la place du nom, qui reste lu par un lecteur d'écran.
const Brand: React.FC<{ hasSession: boolean; onClick: () => void }> = ({ hasSession, onClick }) => (
  <button type="button" onClick={onClick} className={`flex items-center gap-tight px-tight ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}>
    <img src="/mascot/rest.svg" alt="" data-testid="top-bar-mascot" className="h-11 w-11" />
    <span className={brandNameVariants({ onPhone: hasSession ? "hidden" : "shown" })}>OnlyFries</span>
  </button>
);

const SessionCode: React.FC<{ code: string; onCopy: () => void }> = ({ code, onCopy }) => (
  <div className="flex items-stretch gap-tight">
    <p className={`flex flex-col justify-center px-inside ${BLOCK_CLASSES}`}>
      <span className="text-note">Session</span>
      <span className="font-display">{code}</span>
    </p>
    <Button variant="secondary" onClick={onCopy}>
      Copier
    </Button>
  </div>
);
