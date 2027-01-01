import React, { useState } from "react";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { useSlashKey } from "../../hooks/useSlashKey";
import { CommandLine } from "./CommandLine";
import { LazyGameWindow } from "./LazyGameWindow";

type OpenWindow = "none" | "commandLine" | "game";

export const HiddenGameLauncher: React.FC = () => {
  const canPlay = useCanPlayGame();
  const [openWindow, setOpenWindow] = useState<OpenWindow>("none");

  useSlashKey(() => setOpenWindow("commandLine"), canPlay && openWindow === "none");

  const openGame = () => setOpenWindow("game");
  const close = () => setOpenWindow("none");

  return (
    <>
      {openWindow === "commandLine" && <CommandLine onSecretWord={openGame} onClose={close} />}
      {openWindow === "game" && <LazyGameWindow onClose={close} />}
    </>
  );
};
