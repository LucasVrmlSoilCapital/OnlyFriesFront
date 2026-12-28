import { useEffect, useState } from "react";
import motion from "../config/motion.json";

interface LineWithAddRank {
  addRank?: number;
}

/** Un ajout fait rebondir sa ligne une seule fois : un panier montré plus tard ne rejoue pas le rebond. */
export const useAddBounce = (lines: LineWithAddRank[]) => {
  const [lastBouncedAddRank, setLastBouncedAddRank] = useState(0);
  const lastAddRank = Math.max(0, ...lines.map((line) => line.addRank ?? 0));

  useEffect(() => {
    if (lastAddRank <= lastBouncedAddRank) return;

    const bounceTimer = window.setTimeout(() => setLastBouncedAddRank(lastAddRank), motion.cartBounceDurationMs);
    return () => window.clearTimeout(bounceTimer);
  }, [lastAddRank, lastBouncedAddRank]);

  return {
    bouncingAddRank: lastAddRank > lastBouncedAddRank ? lastAddRank : undefined,
    isLineBouncing: ({ addRank = 0 }: LineWithAddRank) => addRank > lastBouncedAddRank,
  };
};
