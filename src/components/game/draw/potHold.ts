import { Point } from "../../../game";

export const POT_SHOULDER = { x: 184, y: 240 };
const AIMING_REACH = 46;
const RECOIL_REACH = 18;
// Vu de biais : le bras monte et descend moins qu'il n'avance.
const REACH_FLATTENING = 0.7;

export const aimingHandAt = (aimAngle: number, recoil: number): Point => {
  const reach = AIMING_REACH - recoil * RECOIL_REACH;

  return {
    x: POT_SHOULDER.x + Math.cos(aimAngle) * reach,
    y: POT_SHOULDER.y + Math.sin(aimAngle) * reach * REACH_FLATTENING,
  };
};
