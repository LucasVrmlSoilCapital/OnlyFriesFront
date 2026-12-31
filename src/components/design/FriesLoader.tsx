import React from "react";
import { Fry } from "./Fry";

const FRY_TILT_AND_DELAY_CLASSES = [
  "-rotate-6",
  "motion-safe:[animation-delay:150ms]",
  "rotate-6 motion-safe:[animation-delay:300ms]",
];

// Pour une page entière qui charge. Dans un bouton, c'est LoadingSpinner.
export const FriesLoader: React.FC = () => (
  // La hauteur laisse aux frites la place de sauter.
  <span role="status" aria-label="Chargement" className="inline-flex h-12 items-end gap-tight">
    {FRY_TILT_AND_DELAY_CLASSES.map((tiltAndDelayClasses) => (
      <Fry
        key={tiltAndDelayClasses}
        className={`h-9 w-3.5 motion-safe:animate-fry-jump ${tiltAndDelayClasses}`}
      />
    ))}
    <span className="sr-only">Chargement</span>
  </span>
);
