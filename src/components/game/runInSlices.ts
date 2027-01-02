import { nextPaint } from "./nextPaint";

// After this duration, the slice yields: the browser paints and answers clicks and keys. The duration
// is short, because the graphics card draws later what the slice asked for.
const SLICE_MS = 8;

/** Runs these jobs one after the other, in slices. Stops when `signal` asks. */
export const runInSlices = async (jobs: (() => void)[], signal: AbortSignal): Promise<void> => {
  let sliceStart = performance.now();

  for (const job of jobs) {
    if (performance.now() - sliceStart >= SLICE_MS) {
      await nextPaint();
      sliceStart = performance.now();
    }
    if (signal.aborted) {
      return;
    }

    job();
  }
};
