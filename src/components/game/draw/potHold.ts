import { Point } from "../../../game";

/** Comment la mascotte tient son pot, dans son repère : tournée vers la droite, son dos est à gauche. */
export interface PotHold {
  hand: Point;
  /** La direction du bec, en radians. */
  angle: number;
  recoil: number;
  isEmpty: boolean;
  isBehindBack: boolean;
}

export const POT_SHOULDER = { x: 184, y: 240 };
const AIMING_REACH = 46;
const RECOIL_REACH = 18;
// Vu de biais : le bras monte et descend moins qu'il n'avance.
const REACH_FLATTENING = 0.7;
// Où la main échange les pots, caché derrière le cornet, le bec vers l'arrière et le bas.
const HAND_BEHIND_BACK = { x: 112, y: 206 };
const ANGLE_BEHIND_BACK = Math.PI - 0.2;
// La main passe par le bas, sous le visage.
const SWING_DIP = 30;

interface PotGesture {
  /** Entre 0 et 1 pendant un rechargement, `null` sinon. */
  reloadProgress: number | null;
  aimAngle: number;
  /** Entre 0 et 1 : le recul du pot juste après un tir. */
  recoil: number;
}

export const potHoldAt = ({ reloadProgress, aimAngle, recoil }: PotGesture): PotHold => {
  if (reloadProgress === null) {
    return { hand: aimingHandAt(aimAngle, recoil), angle: aimAngle, recoil, isEmpty: false, isBehindBack: false };
  }

  // De 0, le pot visé, à 1, dans le dos, au milieu du rechargement, puis de retour à 0.
  const shareOfWayToBack = 1 - Math.abs(2 * reloadProgress - 1);
  const aimingHand = aimingHandAt(aimAngle, 0);
  const hand = {
    x: valueAtShare(aimingHand.x, HAND_BEHIND_BACK.x, shareOfWayToBack),
    y: valueAtShare(aimingHand.y, HAND_BEHIND_BACK.y, shareOfWayToBack) + Math.sin(shareOfWayToBack * Math.PI) * SWING_DIP,
  };
  // Ramené entre -π et π, l'angle fait passer le bec par le bas, et non par le haut.
  const aimAngleWithinHalfTurn = Math.atan2(Math.sin(aimAngle), Math.cos(aimAngle));

  return {
    hand,
    angle: valueAtShare(aimAngleWithinHalfTurn, ANGLE_BEHIND_BACK, shareOfWayToBack),
    recoil: 0,
    isEmpty: reloadProgress < 0.5,
    isBehindBack: shareOfWayToBack > 0.5,
  };
};

const aimingHandAt = (aimAngle: number, recoil: number): Point => {
  const reach = AIMING_REACH - recoil * RECOIL_REACH;

  return {
    x: POT_SHOULDER.x + Math.cos(aimAngle) * reach,
    y: POT_SHOULDER.y + Math.sin(aimAngle) * reach * REACH_FLATTENING,
  };
};

const valueAtShare = (from: number, to: number, share: number): number => from + (to - from) * share;
