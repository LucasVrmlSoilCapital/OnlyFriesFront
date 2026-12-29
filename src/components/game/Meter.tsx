import React from "react";

interface MeterProps {
  label: string;
  value: number;
  max: number;
  /** La taille et l'ombre de la barre. */
  className: string;
  fillClassName: string;
}

export const Meter: React.FC<MeterProps> = ({ label, value, max, className, fillClassName }) => (
  <span
    role="meter"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={value}
    className={`block overflow-hidden rounded-full border-line border-ink bg-paper ${className}`}
  >
    <span className={`block h-full transition-[width] ${fillClassName}`} style={{ width: `${(100 * value) / max}%` }} />
  </span>
);
