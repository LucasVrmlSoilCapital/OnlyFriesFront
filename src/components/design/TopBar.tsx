import React from "react";
import { cva } from "class-variance-authority";
import { Button } from "./Button";

const brandNameVariants = cva("font-display text-heading", {
  variants: {
    onPhone: {
      shown: "",
      hidden: "sr-only sm:not-sr-only",
    },
  },
});

interface TopBarProps {
  fullName?: string;
  email: string;
  session?: { code: string; onCopy: () => void };
}

export const TopBar: React.FC<TopBarProps> = ({ fullName, email, session }) => (
  <div className="font-body text-body text-ink">
    <header className="flex items-center gap-tight border-b-line border-ink bg-awning px-inside py-inside sm:px-edge">
      <Brand hasSession={Boolean(session)} />
      {session && <SessionCode code={session.code} onCopy={session.onCopy} />}
      <Initials fullName={fullName?.trim()} email={email} />
    </header>
    <div aria-hidden="true" data-testid="awning-trim" className="h-6 bg-awning-trim bg-repeat-x"></div>
  </div>
);

// Sur téléphone, le code de la session prend la place du nom, qui reste lu par un lecteur d'écran.
const Brand: React.FC<{ hasSession: boolean }> = ({ hasSession }) => (
  <div className="flex items-center gap-tight rounded-block border-line border-ink bg-block px-tight shadow-hard">
    <img src="/mascot/rest.svg" alt="" data-testid="top-bar-mascot" className="h-11 w-11" />
    <span className={brandNameVariants({ onPhone: hasSession ? "hidden" : "shown" })}>OnlyFries</span>
  </div>
);

const SessionCode: React.FC<{ code: string; onCopy: () => void }> = ({ code, onCopy }) => (
  <div className="flex items-stretch gap-tight">
    <p className="flex flex-col justify-center rounded-block border-line border-ink bg-block px-inside shadow-hard">
      <span className="text-note">Session</span>
      <span className="font-display">{code}</span>
    </p>
    <Button variant="secondary" onClick={onCopy}>
      Copier
    </Button>
  </div>
);

const Initials: React.FC<{ fullName?: string; email: string }> = ({ fullName, email }) => (
  <span
    role="img"
    aria-label={fullName || email}
    className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-line border-ink bg-page font-bold shadow-hard"
  >
    {getInitials(fullName || email)}
  </span>
);

// Un email n'a pas d'espace : il compte pour un seul mot et donne sa première lettre.
const getInitials = (nameOrEmail: string) => {
  const firstTwoWords = nameOrEmail.split(/\s+/).slice(0, 2);
  const firstLetters = firstTwoWords.map((word) => word.charAt(0));

  return firstLetters.join("").toUpperCase();
};
