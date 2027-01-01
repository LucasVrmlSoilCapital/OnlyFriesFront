import React from "react";
import { heldWeapon, ketchupPotSize } from "../../game";
import { HeldFricadelle } from "./HeldFricadelle";
import { Magazine } from "./Magazine";
import { GameStats } from "./stats";

/** Au coin de la place, ce avec quoi la mascotte tire : son pot et ce qu'il reste dedans, ou sa fricadelle. */
export const WeaponCorner: React.FC<Pick<GameStats, "shotsLeft" | "reloadPercent" | "upgrades">> = ({ shotsLeft, reloadPercent, upgrades }) => {
  const weapon = heldWeapon(upgrades);
  if (weapon === "fricadelle") {
    return <HeldFricadelle />;
  }

  return <Magazine shotsLeft={shotsLeft} reloadPercent={reloadPercent} magazineSize={ketchupPotSize(upgrades)} weapon={weapon} />;
};
