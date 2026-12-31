import React, { useEffect, useState } from "react";
import { FryRain } from "../design";

interface ConfirmedOrderRainProps {
  sessionCode: string;
  userId: string;
}

/**
 * La pluie de frites d'une commande confirmée, une seule fois par session et par personne dans ce navigateur.
 * Dans un onglet caché, elle attend que la personne le regarde.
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
