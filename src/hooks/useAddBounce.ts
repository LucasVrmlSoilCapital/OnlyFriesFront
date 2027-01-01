import { useEffect, useState } from "react";
import motion from "../config/motion.json";

interface LineWithAddRank {
  addRank?: number;
}

/** An add makes its line bounce only once: a cart shown later does not replay the bounce. */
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
