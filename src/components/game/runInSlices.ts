import { nextPaint } from "./nextPaint";

// Au bout de cette durée, la tranche rend la main : le navigateur peint et répond aux clics et aux touches. La durée
// est courte, parce que la carte graphique trace après coup ce que la tranche a demandé.
const SLICE_MS = 8;

/** Fait ces travaux l'un après l'autre, par tranches. S'arrête quand `signal` le demande. */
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
