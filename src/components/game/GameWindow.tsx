import React, { useEffect, useRef, useState } from "react";
import { Button } from "../design";
import { useFocusOnOpen } from "../design/dialogFocus";
import { KETCHUP, PLAYER } from "../../game";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { useGameScoreboard } from "../../hooks/useGameScoreboard";
import { GameResult, saveBestScore } from "./bestScore";
import { BossBars } from "./BossBars";
import { GameBoosts } from "./GameBoosts";
import { GameHud } from "./GameHud";
import { EndScreen, StartScreen } from "./GameScreens";
import { GameStage } from "./GameStage";
import { GameWindowFrame } from "./GameWindowFrame";
import { WeaponCorner } from "./WeaponCorner";
import { MuteButton } from "./MuteButton";
import { UpgradesHeld } from "./UpgradesHeld";
import { createGameSound } from "./sound/gameSound";
import { openWebAudio } from "./sound/webAudio";
import { GameStats } from "./stats";
import { GameArt } from "./draw/gameArt";
import { useTranslation } from "react-i18next";

const STATS_AT_START: GameStats = { vitamins: 0, score: 0, wave: 0, burgers: PLAYER.startingBurgers, shotsLeft: KETCHUP.potSize, reloadPercent: null, boosts: [], bosses: [], isAutoShootingOn: false, sprintPercent: 100, upgrades: { multiShot: 0, blast: 0, sprint: 0, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 }, pickleReturnSeconds: 0 };

interface GameWindowProps {
  sessionCode?: string;
  onClose: () => void;
  /** The scenery and the drawings prepared during loading, kept from one game to the next. */
  artRef?: React.RefObject<GameArt | null>;
  /** The window finishes preparing under the loading indicator. */
  isCovered?: boolean;
}

export const GameWindow: React.FC<GameWindowProps> = ({ sessionCode, onClose, artRef, isCovered = false }) => {
  const { t } = useTranslation();
  const windowRef = useRef<HTMLDivElement>(null);
  const [isStarted, setIsStarted] = useState(false);
  // Changes at each new game: the stage starts from scratch.
  const [gameNumber, setGameNumber] = useState(0);
  const [stats, setStats] = useState(STATS_AT_START);
  const [result, setResult] = useState<GameResult | null>(null);

  const [sound] = useState(() => createGameSound(openWebAudio));
  const [isMuted, setIsMuted] = useState(sound.isMuted);

  const { scoreboard, startScoredGame, sendScore } = useGameScoreboard(sessionCode);

  useFocusOnOpen(windowRef, !isCovered);
  useEffect(() => {
    sound.prepare();

    return sound.close;
  }, [sound]);

  const isGameInProgress = isStarted && !result;

  // During a game, the game loop listens to Escape, to pause and resume.
  // Under the loading indicator, its window listens to it.
  useEscapeKey(onClose, !isGameInProgress && !isCovered);

  // The focus goes to the window: the space bar must press no button during the game.
  const start = () => {
    startScoredGame();
    sound.startGame();
    setIsStarted(true);
    windowRef.current?.focus();
  };

  const replay = () => {
    startScoredGame();
    sound.startGame();
    setGameNumber(gameNumber + 1);
    setStats(STATS_AT_START);
    setResult(null);
    windowRef.current?.focus();
  };

  const endGame = (score: number) => {
    setResult(saveBestScore(score));
    sendScore(score, stats.wave);
  };

  const toggleMute = () => {
    sound.setMuted(!isMuted);
    setIsMuted(!isMuted);
    // In mid game, the space bar must not press this button again.
    if (isGameInProgress) {
      windowRef.current?.focus();
    }
  };

  // During a game, the right click does not open the browser menu, because it throws a burger.
  const blockBrowserMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isGameInProgress) {
      event.preventDefault();
    }
  };

  return (
    <GameWindowFrame
      windowRef={windowRef}
      besideTitle={isStarted && <GameHud {...stats} />}
      onContextMenu={blockBrowserMenu}
      isCovered={isCovered}
      actions={
        <>
          <MuteButton isMuted={isMuted} onToggle={toggleMute} />
          <Button variant="secondary" shape="round" aria-label={t("game.close")} onClick={onClose}>
            ×
          </Button>
        </>
      }
    >
      <GameStage
        key={gameNumber}
        isStarted={isStarted}
        isEndScreenShown={result !== null}
        onStats={setStats}
        onEvents={sound.playEvents}
        onPauseChange={sound.setPaused}
        onGameOver={endGame}
        onQuit={onClose}
        artRef={artRef}
      >
        {isGameInProgress && <WeaponCorner shotsLeft={stats.shotsLeft} reloadPercent={stats.reloadPercent} upgrades={stats.upgrades} />}
        {isGameInProgress && <GameBoosts boosts={stats.boosts} doubleSauceLevel={stats.upgrades.doubleSauce} />}
        {isGameInProgress && <UpgradesHeld upgrades={stats.upgrades} pickleReturnSeconds={stats.pickleReturnSeconds} isAboveBossBars={stats.bosses.length > 0} />}
        {isGameInProgress && stats.bosses.length > 0 && <BossBars bosses={stats.bosses} />}
      </GameStage>
      {!isStarted && <StartScreen onStart={start} />}
      {result && <EndScreen {...result} scoreboard={scoreboard} onReplay={replay} />}
    </GameWindowFrame>
  );
};
