import React from "react";

/** Une frite de Bintje. La classe donne sa taille et son mouvement. */
export const Fry: React.FC<{ className: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <span data-testid="fry" className={`rounded border-line border-ink bg-fry shadow-hard-sm ${className}`} style={style}>
    {/* Le reflet, comme sur les frites de la mascotte. */}
    <span className="ml-0.5 mt-1 block h-3 w-0.5 rounded-full bg-block" />
  </span>
);
