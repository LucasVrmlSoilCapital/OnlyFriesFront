import React, { useEffect, useRef, useState } from "react";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { FOCUS_CLASSES } from "./focusClasses";
import { ProfilePicture } from "./ProfilePicture";

export interface AccountButtonProps {
  fullName?: string;
  email: string;
  accessoryIds: readonly string[];
  onOpenProfile: () => void;
  onSignOut: () => void;
  isBlockInitiallyOpen?: boolean;
}

/** L'image de la personne : un clic ouvre son bloc, un appui en dehors ou Échap le ferme. */
export const AccountButton: React.FC<AccountButtonProps> = ({
  fullName,
  email,
  accessoryIds,
  onOpenProfile,
  onSignOut,
  isBlockInitiallyOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(isBlockInitiallyOpen);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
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
        buttonRef.current?.focus();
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

  const closeAndOpenProfile = () => {
    // Le bouton « Mon profil » disparaît avec le bloc : la fenêtre rendra le focus à l'image.
    buttonRef.current?.focus();
    setIsOpen(false);
    onOpenProfile();
  };

  return (
    <div ref={containerRef} className="relative ml-auto shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-label={nameOrEmail}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={`block rounded-full shadow-hard ${FOCUS_CLASSES}`}
      >
        <ProfilePicture accessoryIds={accessoryIds} label={nameOrEmail} className="h-10 w-10" />
      </button>
      {isOpen && (
        <div
          role="group"
          aria-label="Mon compte"
          className={`absolute right-0 top-full z-10 mt-tight w-max max-w-[min(20rem,calc(100vw-2rem))] space-y-tight p-inside text-left ${BLOCK_CLASSES}`}
        >
          {trimmedName && <p className="break-words font-bold">{trimmedName}</p>}
          <p className="break-all text-note">{email}</p>
          <div className="flex flex-col items-start gap-tight">
            <Button variant="secondary" onClick={closeAndOpenProfile}>
              Mon profil
            </Button>
            <Button variant="secondary" onClick={onSignOut}>
              Se déconnecter
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
