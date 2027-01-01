import React, { useEffect, useState } from "react";
import { FryRain } from "../design";

interface ConfirmedOrderRainProps {
  sessionCode: string;
  userId: string;
}

/**
 * The fry rain of a confirmed order, only once per session and per person in this browser.
 * In a hidden tab, it waits until the person looks at it.
 */
export const ConfirmedOrderRain: React.FC<ConfirmedOrderRainProps> = ({ sessionCode, userId }) => {
  const [isRaining, setIsRaining] = useState(false);
  const seenRainKey = `onlyfries.fryRain.${sessionCode}.${userId}`;

  useEffect(() => {
    const rainOnFirstLook = () => {
      if (document.visibilityState !== "visible" || localStorage.getItem(seenRainKey) !== null) return;

      localStorage.setItem(seenRainKey, "seen");
      setIsRaining(true);
    };

    rainOnFirstLook();
    document.addEventListener("visibilitychange", rainOnFirstLook);
    return () => document.removeEventListener("visibilitychange", rainOnFirstLook);
  }, [seenRainKey]);

  return isRaining ? <FryRain /> : null;
};
