import React, { useRef, useState } from "react";
import { Button } from "../design";
import { SceneEvent } from "./scene";
import { VIEW } from "./projection";
import { GameStats } from "./stats";
import { UpgradeChoice } from "./UpgradeChoice";
import { useGameLoop } from "../../hooks/useGameLoop";

interface GameStageProps {
  isStarted: boolean;
  isEndScreenShown: boolean;
  onEvents: (events: SceneEvent[]) => void;
  onPauseChange: (isPaused: boolean) => void;
  onStats: (stats: GameStats) => void;
  onGameOver: (score: number) => void;
  onQuit: () => void;
}

export const GameStage: React.FC<GameStageProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const { isPaused, resume, upgradesHeldAtChoice, chooseUpgrade } = useGameLoop(canvasRef, seed, props);

  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        aria-label="Le terrain de jeu"
        className={`max-h-full w-full max-w-full object-contain ${props.isStarted && !isPaused && !upgradesHeldAtChoice ? "cursor-none" : ""}`}
        style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}`, maxWidth: VIEW.width * 1.3 }}
      />
      {upgradesHeldAtChoice && !isPaused && <UpgradeChoice upgrades={upgradesHeldAtChoice} onChoose={chooseUpgrade} />}
      {isPaused && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-between bg-ink/60">
          <p className="font-display text-title uppercase text-paper">Jeu en pause</p>
          <Button onClick={resume}>Reprendre</Button>
          <Button variant="secondary" onClick={props.onQuit}>
            Quitter le jeu
          </Button>
        </div>
      )}
    </div>
  );
};
