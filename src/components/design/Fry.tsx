import React from "react";

/** One of Bintje's fries. The class gives its size and its motion. */
export const Fry: React.FC<{ className: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <span data-testid="fry" className={`rounded border-line border-ink bg-fry shadow-hard-sm ${className}`} style={style}>
    {/* The highlight, as on the mascot's fries. */}
    <span className="ml-0.5 mt-1 block h-3 w-0.5 rounded-full bg-block" />
  </span>
);
