import React, { useEffect, useRef, useState } from "react";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { FOCUS_CLASSES } from "./focusClasses";

export interface AccountButtonProps {
  fullName?: string;
  email: string;
  onSignOut: () => void;
  isBlockInitiallyOpen?: boolean;
}

/** Les initiales de la personne : un clic ouvre son bloc, un appui en dehors ou Échap le ferme. */
export const AccountButton: React.FC<AccountButtonProps> = ({ fullName, email, onSignOut, isBlockInitiallyOpen = false }) => {
  const [isOpen, setIsOpen] = useState(isBlockInitiallyOpen);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialsRef = useRef<HTMLButtonElement>(null);
  const trimmedName = fullName?.trim();
  const nameOrEmail = trimmedName || email;

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsidePress = (event: Event) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        initialsRef.current?.focus();
      }
    };

    // pointerdown et non mousedown : sur iPhone, un appui sur le fond de page n'envoie pas mousedown.
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative ml-auto shrink-0">
      <button
        ref={initialsRef}
        type="button"
        aria-label={nameOrEmail}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex h-10 w-10 items-center justify-center rounded-full border-line border-ink bg-page font-bold shadow-hard ${FOCUS_CLASSES}`}
      >
        {getInitials(nameOrEmail)}
      </button>
      {isOpen && (
        <div
          role="group"
          aria-label="Mon compte"
          className={`absolute right-0 top-full z-10 mt-tight w-max max-w-[min(20rem,calc(100vw-2rem))] space-y-tight p-inside text-left ${BLOCK_CLASSES}`}
        >
          {trimmedName && <p className="break-words font-bold">{trimmedName}</p>}
          <p className="break-all text-note">{email}</p>
          <Button variant="secondary" onClick={onSignOut}>
            Se déconnecter
          </Button>
        </div>
      )}
    </div>
  );
};

// Un email n'a pas d'espace : il compte pour un seul mot et donne sa première lettre.
const getInitials = (nameOrEmail: string) => {
  const firstTwoWords = nameOrEmail.split(/\s+/).slice(0, 2);
  const firstLetters = firstTwoWords.map((word) => word.charAt(0));

  return firstLetters.join("").toUpperCase();
};
