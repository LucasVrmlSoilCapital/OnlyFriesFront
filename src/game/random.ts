interface RandomDraw {
  value: number;
  randomState: number;
}

/**
 * mulberry32 generator: it only uses integer operations, so the same state gives the same sequence everywhere. `value`
 * is between 0 included and 1 excluded.
 */
export const nextRandom = (randomState: number): RandomDraw => {
  const nextState = (randomState + 0x6d2b79f5) | 0;
  let mixed = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  const value = ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;

  return { value, randomState: nextState };
};
