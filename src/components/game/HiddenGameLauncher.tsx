import React, { startTransition, Suspense, useState } from "react";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { useSlashKey } from "../../hooks/useSlashKey";
import { CommandLine } from "./CommandLine";
import { LazyGameWindow } from "./LazyGameWindow";

type OpenWindow = "none" | "commandLine" | "game";

export const HiddenGameLauncher: React.FC = () => {
  const canPlay = useCanPlayGame();
  const [openWindow, setOpenWindow] = useState<OpenWindow>("none");

  useSlashKey(() => setOpenWindow("commandLine"), canPlay && openWindow === "none");

  // La transition garde la ligne de commande à l'écran tant que le code du jeu se charge.
  const openGame = () => startTransition(() => setOpenWindow("game"));
  const close = () => setOpenWindow("none");

  return (
    <>
      {openWindow === "commandLine" && <CommandLine onSecretWord={openGame} onClose={close} />}
      <Suspense fallback={null}>{openWindow === "game" && <LazyGameWindow onClose={close} />}</Suspense>
    </>
  );
};
