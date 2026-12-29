interface RandomDraw {
  value: number;
  randomState: number;
}

/**
 * Générateur mulberry32 : il n'utilise que des opérations entières, donc un même état donne la même suite partout.
 * `value` est entre 0 compris et 1 exclu.
 */
export const nextRandom = (randomState: number): RandomDraw => {
  const nextState = (randomState + 0x6d2b79f5) | 0;
  let mixed = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  const value = ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;

  return { value, randomState: nextState };
};
