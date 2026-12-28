import React from "react";

// Chaque frite penche à sa façon et saute un peu après sa voisine.
const FRY_CLASSES = [
  "-rotate-6",
  "motion-safe:[animation-delay:150ms]",
  "rotate-6 motion-safe:[animation-delay:300ms]",
];

// Pour une page entière qui charge. Dans un bouton, c'est LoadingSpinner.
export const FriesLoader: React.FC = () => (
  // La hauteur laisse aux frites la place de sauter.
  <span role="status" aria-label="Chargement" className="inline-flex h-12 items-end gap-tight">
    {FRY_CLASSES.map((fryClasses) => (
      <span
        key={fryClasses}
        data-testid="fry"
        className={`h-9 w-3.5 rounded border-line border-ink bg-fry shadow-hard-sm motion-safe:animate-fry-jump ${fryClasses}`}
      >
        {/* Le reflet, comme sur les frites de la mascotte. */}
        <span className="ml-0.5 mt-1 block h-3 w-0.5 rounded-full bg-block" />
      </span>
    ))}
    <span className="sr-only">Chargement</span>
  </span>
);
