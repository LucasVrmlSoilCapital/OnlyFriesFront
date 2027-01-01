import React, { useEffect, useState } from "react";
import motion from "../../config/motion.json";
import { Fry } from "./Fry";

const FRY_COUNT = 60;
const FRY_SIZE_CLASSES = ["h-9 w-3.5", "h-12 w-4", "h-16 w-5"];
const LATEST_FALL_DELAY_MS = 1200;
const SHORTEST_FALL_MS = 1200;
const MAX_TILT_DEG = 45;
const MAX_SPIN_DEG = 270;

// The fractional parts of the multiples of an irrational number spread between 0 and 1 without clumping.
// Nothing is random: the rain is the same for everyone.
const INVERSE_GOLDEN_RATIO = 0.618034;
const SQUARE_ROOT_OF_TWO = 1.414214;
const SQUARE_ROOT_OF_THREE = 1.732051;

const spreadBetween0And1 = (index: number, irrational: number) => (index * irrational) % 1;

// A share of 0 gives the angle -maxDeg, a share of 1 the angle maxDeg.
const angleWithin = (share: number, maxDeg: number) => Math.round((share - 0.5) * 2 * maxDeg);

const getFall = (index: number) => {
  const leftShare = spreadBetween0And1(index, INVERSE_GOLDEN_RATIO);
  const delayAndSpinShare = spreadBetween0And1(index, SQUARE_ROOT_OF_TWO);
  const durationAndTiltShare = spreadBetween0And1(index, SQUARE_ROOT_OF_THREE);
  const delayMs = Math.round(delayAndSpinShare * LATEST_FALL_DELAY_MS);
  const longestFallMs = motion.fryRainDurationMs - delayMs;
  const durationMs = Math.round(SHORTEST_FALL_MS + durationAndTiltShare * (longestFallMs - SHORTEST_FALL_MS));
  const tiltDeg = angleWithin(durationAndTiltShare, MAX_TILT_DEG);
  const spinDeg = angleWithin(delayAndSpinShare, MAX_SPIN_DEG);

  return {
    left: `${leftShare * 100}%`,
    animationDelay: `${delayMs}ms`,
    animationDuration: `${durationMs}ms`,
    "--fry-tilt": `${tiltDeg}deg`,
    "--fry-spin": `${spinDeg}deg`,
  };
};

const FALLS = Array.from({ length: FRY_COUNT }, (_, index) => getFall(index));

/** Fries fall over the whole screen, once, then the rain removes itself. */
export const FryRain: React.FC = () => {
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    const endTimer = window.setTimeout(() => setIsOver(true), motion.fryRainDurationMs);
    return () => window.clearTimeout(endTimer);
  }, []);

  if (isOver) return null;

  return (
    <div
      data-testid="fry-rain"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] overflow-hidden motion-reduce:hidden"
    >
      {FALLS.map((fall, index) => (
        <Fry
          key={index}
          style={fall}
          className={`absolute -top-24 motion-safe:animate-fry-fall ${FRY_SIZE_CLASSES[index % FRY_SIZE_CLASSES.length]}`}
        />
      ))}
    </div>
  );
};
