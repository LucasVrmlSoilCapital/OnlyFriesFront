import React from "react";

export const Initials: React.FC<{ fullName?: string; email: string }> = ({ fullName, email }) => (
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
