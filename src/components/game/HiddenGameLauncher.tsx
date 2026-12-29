import React, { useState } from "react";
import { useCanPlayGame } from "../../hooks/useCanPlayGame";
import { useSlashKey } from "../../hooks/useSlashKey";
import { CommandLine } from "./CommandLine";

export const HiddenGameLauncher: React.FC = () => {
  const canPlay = useCanPlayGame();
  const [isCommandLineOpen, setIsCommandLineOpen] = useState(false);

  useSlashKey(() => setIsCommandLineOpen(true), canPlay && !isCommandLineOpen);

  return isCommandLineOpen ? <CommandLine onClose={() => setIsCommandLineOpen(false)} /> : null;
};
