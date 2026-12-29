import { useEffect, useState } from "react";
import { getFriteriesNear } from "../api/friteries";
import { USUAL_FRITERIE } from "../config/friterie";
import { NearbyFriterie } from "../types/restaurant";
import { getBrowserPosition } from "../utils/browserPosition";

export type NearbyFriteriesSearch =
  | { state: "loading" }
  | { state: "failed" }
  // Sans position, la liste est celle autour de la friterie habituelle.
  | { state: "loaded"; friteries: NearbyFriterie[]; isAroundUsualFriterie: boolean };

/** Demande la position au navigateur, puis cherche les friteries autour d'elle. */
export const useNearbyFriteriesSearch = (): NearbyFriteriesSearch => {
  const [nearbyFriteriesSearch, setNearbyFriteriesSearch] = useState<NearbyFriteriesSearch>({ state: "loading" });

  useEffect(() => {
    const findFriteries = async () => {
      try {
        const position = await getBrowserPosition();
        const friteries = await getFriteriesNear(position ?? USUAL_FRITERIE.position);
        setNearbyFriteriesSearch({ state: "loaded", friteries, isAroundUsualFriterie: position === null });
      } catch (error) {
        console.error("Erreur lors de la recherche des friteries:", error);
        setNearbyFriteriesSearch({ state: "failed" });
      }
    };

    findFriteries();
  }, []);

  return nearbyFriteriesSearch;
};
