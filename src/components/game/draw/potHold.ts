import { Point } from "../../../game";

/** How the mascot holds its pot, in its own frame: facing right, its back is on the left. */
export interface PotHold {
  hand: Point;
  /** The direction of the spout, in radians. */
  angle: number;
  recoil: number;
  isEmpty: boolean;
  isBehindBack: boolean;
}

export const POT_SHOULDER = { x: 184, y: 240 };
const AIMING_REACH = 46;
const RECOIL_REACH = 18;
// Seen at an angle: the arm goes up and down less than it moves forward.
const REACH_FLATTENING = 0.7;
// Where the hand swaps pots, hidden behind the fry cone, spout back and down.
const HAND_BEHIND_BACK = { x: 112, y: 206 };
const ANGLE_BEHIND_BACK = Math.PI - 0.2;
// The hand goes by the bottom, under the face.
const SWING_DIP = 30;

interface PotGesture {
  /** Between 0 and 1 during a reload, `null` otherwise. */
  reloadProgress: number | null;
  aimAngle: number;
  /** Between 0 and 1: the pot recoil just after a shot. */
  recoil: number;
}

export const potHoldAt = ({ reloadProgress, aimAngle, recoil }: PotGesture): PotHold => {
  if (reloadProgress === null) {
    return { hand: aimingHandAt(aimAngle, recoil), angle: aimAngle, recoil, isEmpty: false, isBehindBack: false };
  }

  // From 0, the aimed pot, to 1, behind the back, at mid reload, then back to 0.
  const shareOfWayToBack = 1 - Math.abs(2 * reloadProgress - 1);
  const aimingHand = aimingHandAt(aimAngle, 0);
  const hand = {
    x: valueAtShare(aimingHand.x, HAND_BEHIND_BACK.x, shareOfWayToBack),
    y: valueAtShare(aimingHand.y, HAND_BEHIND_BACK.y, shareOfWayToBack) + Math.sin(shareOfWayToBack * Math.PI) * SWING_DIP,
  };
  // Brought back between -π and π, the angle makes the spout go by the bottom, not by the top.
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
