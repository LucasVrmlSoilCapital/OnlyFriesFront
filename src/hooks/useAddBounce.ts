import { useEffect, useState } from "react";
import motion from "../config/motion.json";

interface LineWithAddRank {
  addRank?: number;
}

/** Un ajout fait rebondir sa ligne une seule fois : un panier montré plus tard ne rejoue pas le rebond. */
export const useAddBounce = (lines: LineWithAddRank[]) => {
  const [lastBouncedRank, setLastBouncedRank] = useState(0);
  const lastAddRank = Math.max(0, ...lines.map((line) => line.addRank ?? 0));

  useEffect(() => {
    if (lastAddRank <= lastBouncedRank) return;

    const bounceTimer = window.setTimeout(() => setLastBouncedRank(lastAddRank), motion.cartBounceDurationMs);
    return () => window.clearTimeout(bounceTimer);
  }, [lastAddRank, lastBouncedRank]);

  return {
    bouncingAddRank: lastAddRank > lastBouncedRank ? lastAddRank : undefined,
    isLineBouncing: ({ addRank = 0 }: LineWithAddRank) => addRank > lastBouncedRank,
  };
};
