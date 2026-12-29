import React from "react";
import { GameStats } from "./GameHud";

interface GameStageProps {
  isStarted: boolean;
  onStats: (stats: GameStats) => void;
  onGameOver: (score: number) => void;
}

export const GameStage: React.FC<GameStageProps> = () => null;
