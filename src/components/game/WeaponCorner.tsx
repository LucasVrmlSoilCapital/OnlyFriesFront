import React from "react";
import { heldWeapon, ketchupPotSize } from "../../game";
import { HeldFricadelle } from "./HeldFricadelle";
import { KetchupPot } from "./KetchupPot";
import { GameStats } from "./stats";

/** Au coin de la place, ce avec quoi la mascotte tire : son pot et ce qu'il reste dedans, ou sa fricadelle. */
export const WeaponCorner: React.FC<Pick<GameStats, "shotsLeft" | "reloadPercent" | "upgrades">> = ({ shotsLeft, reloadPercent, upgrades }) => {
  const weapon = heldWeapon(upgrades);
  if (weapon === "fricadelle") {
    return <HeldFricadelle />;
  }

  return <KetchupPot shotsLeft={shotsLeft} reloadPercent={reloadPercent} potSize={ketchupPotSize(upgrades)} weapon={weapon} />;
};
