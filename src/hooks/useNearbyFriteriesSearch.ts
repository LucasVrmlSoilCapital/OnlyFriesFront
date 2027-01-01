import { useEffect, useState } from "react";
import { getFriteriesNear } from "../api/friteries";
import { USUAL_FRITERIE } from "../config/friterie";
import { NearbyFriterie } from "../types/restaurant";
import { getBrowserPosition } from "../utils/browserPosition";

export type NearbyFriteriesSearch =
  | { state: "loading" }
  | { state: "failed" }
  // Without a position, the list is the one around the usual friterie.
  | { state: "loaded"; friteries: NearbyFriterie[]; isAroundUsualFriterie: boolean };

/** Asks the browser for the position, then searches the friteries around it. */
export const useNearbyFriteriesSearch = (): NearbyFriteriesSearch => {
  const [nearbyFriteriesSearch, setNearbyFriteriesSearch] = useState<NearbyFriteriesSearch>({ state: "loading" });

  useEffect(() => {
    const findFriteries = async () => {
      try {
        const position = await getBrowserPosition();
        const friteries = await getFriteriesNear(position ?? USUAL_FRITERIE.position);
        setNearbyFriteriesSearch({ state: "loaded", friteries, isAroundUsualFriterie: position === null });
      } catch (error) {
        console.error("Error while searching for friteries:", error);
        setNearbyFriteriesSearch({ state: "failed" });
      }
    };

    findFriteries();
  }, []);

  return nearbyFriteriesSearch;
};
