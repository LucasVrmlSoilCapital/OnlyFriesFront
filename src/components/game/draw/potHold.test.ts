import { potHoldAt } from "./potHold";

// The frame of the mascot facing right: its back is on the left, the pot shoulder on the right, at x = 184.
const SHOULDER_X = 184;
const SHOULDER_Y = 240;
// How far the hand moves toward the aimed point, and the share of it left in height.
const AIMING_REACH = 46;
const REACH_FLATTENING = 0.7;

describe("how Bintje holds her pot", () => {
  test("with no reload, she holds her full pot toward where she aims", () => {
    const hold = potHoldAt({ reloadProgress: null, aimAngle: 0, recoil: 0 });

    expect(hold).toMatchObject({ hand: { x: SHOULDER_X + AIMING_REACH, y: SHOULDER_Y }, angle: 0, isEmpty: false, isBehindBack: false });
  });

  test("halfway through a reload, the pot is behind her back, pointing backwards", () => {
    const { hand, angle, isBehindBack } = potHoldAt({ reloadProgress: 0.5, aimAngle: 0, recoil: 0 });

    expect(isBehindBack).toBe(true);
    expect(hand.x).toBeLessThan(SHOULDER_X - AIMING_REACH);
    expect(Math.cos(angle)).toBeLessThan(0);
  });

  test("the pot she puts away is empty, and the pot she brings out is full", () => {
    const puttingAway = potHoldAt({ reloadProgress: 0.25, aimAngle: 0, recoil: 0 });
    const bringingOut = potHoldAt({ reloadProgress: 0.75, aimAngle: 0, recoil: 0 });

    expect(puttingAway.isEmpty).toBe(true);
    expect(bringingOut.isEmpty).toBe(false);
  });

  test("as the reload ends, the full pot is back where she aims", () => {
    const { hand } = potHoldAt({ reloadProgress: 1, aimAngle: Math.PI / 2, recoil: 0 });

    expect(hand.x).toBeCloseTo(SHOULDER_X);
    expect(hand.y).toBeCloseTo(SHOULDER_Y + AIMING_REACH * REACH_FLATTENING);
  });

  test("a pot on its way to her back takes no recoil", () => {
    const { recoil } = potHoldAt({ reloadProgress: 0.25, aimAngle: 0, recoil: 1 });

    expect(recoil).toBe(0);
  });

  test("facing left and aiming up, she swings the spout to her back from below, not over the top", () => {
    // Facing left, the mascot aims up left with an angle beyond π.
    const { angle } = potHoldAt({ reloadProgress: 0.25, aimAngle: 1.75 * Math.PI, recoil: 0 });

    // Halfway to the back, the spout points down.
    expect(Math.sin(angle)).toBeGreaterThan(0);
  });
});
