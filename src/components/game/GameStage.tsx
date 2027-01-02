import React, { useRef, useState } from "react";
import { Button } from "../design";
import { SceneEvent } from "./scene";
import { GameStats } from "./stats";
import { UpgradeChoice } from "./UpgradeChoice";
import { useGameLoop } from "../../hooks/useGameLoop";
import { VIEW } from "./projection";
import { GameArt } from "./draw/gameArt";
import { useTranslation } from "react-i18next";

interface GameStageProps {
  isStarted: boolean;
  isEndScreenShown: boolean;
  onEvents: (events: SceneEvent[]) => void;
  onPauseChange: (isPaused: boolean) => void;
  onStats: (stats: GameStats) => void;
  onGameOver: (score: number) => void;
  onQuit: () => void;
  /** The scenery and the drawings kept from one game to the next. */
  artRef?: React.RefObject<GameArt | null>;
  /** The blocks laid on the drawing, under the pause and upgrade screens. */
  children?: React.ReactNode;
}

const DRAWING_RATIO = VIEW.width / VIEW.height;
// The box of the drawing in the canvas. The drawing keeps its proportions, so margins may remain on two sides of the canvas.
const DRAWING_BOX_STYLE = { width: `min(100cqw, 100cqh * ${DRAWING_RATIO})`, aspectRatio: DRAWING_RATIO };

export const GameStage: React.FC<GameStageProps> = (props) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const { isPaused, resume, gameAtChoice, chooseUpgrade } = useGameLoop(canvasRef, seed, props);

  return (
    <div className="absolute inset-0 flex items-center justify-center [container-type:size]">
      <canvas
        ref={canvasRef}
        aria-label={t("game.canvasLabel")}
        className={`h-full w-full object-contain ${props.isStarted && !isPaused && !gameAtChoice ? "cursor-none" : ""}`}
      />
      {/* `data-choice` tells the blocks laid on the drawing that an upgrade choice is open. */}
      <div className="group pointer-events-none absolute" data-choice={gameAtChoice ? "" : undefined} style={DRAWING_BOX_STYLE}>
        {props.children}
      </div>
      {gameAtChoice && !isPaused && (
        <UpgradeChoice offer={gameAtChoice.upgradeOffer} upgrades={gameAtChoice.upgrades} onChoose={chooseUpgrade} />
      )}
      {isPaused && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-between bg-ink/60">
          <p className="font-display text-title uppercase text-paper">{t("game.pauseScreen.title")}</p>
          <Button onClick={resume}>{t("game.pauseScreen.resume")}</Button>
          <Button variant="secondary" onClick={props.onQuit}>
            {t("game.pauseScreen.quit")}
          </Button>
        </div>
      )}
    </div>
  );
};
