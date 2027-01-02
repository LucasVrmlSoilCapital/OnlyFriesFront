import React from "react";
import { heldWeapon, ketchupPotSize } from "../../game";
import { HeldFricadelle } from "./HeldFricadelle";
import { Magazine } from "./Magazine";
import { GameStats } from "./stats";

/** In the corner of the square, what the mascot shoots with: its pot and what is left in it, or its Fricadelle. */
export const WeaponCorner: React.FC<Pick<GameStats, "shotsLeft" | "reloadPercent" | "upgrades">> = ({ shotsLeft, reloadPercent, upgrades }) => {
  const weapon = heldWeapon(upgrades);
  if (weapon === "fricadelle") {
    return <HeldFricadelle />;
  }

  return <Magazine shotsLeft={shotsLeft} reloadPercent={reloadPercent} magazineSize={ketchupPotSize(upgrades)} weapon={weapon} />;
};
