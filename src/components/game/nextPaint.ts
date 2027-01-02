/** Resolves once the browser has painted what is on screen. */
export const nextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    // A frame request runs just before the paint: the task it schedules runs after.
    requestAnimationFrame(() => setTimeout(resolve));
  });
