/** Tient sa promesse une fois que le navigateur a peint ce qui est à l'écran. */
export const nextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    // Une demande d'image passe juste avant la peinture : la tâche qu'elle programme passe après.
    requestAnimationFrame(() => setTimeout(resolve));
  });
