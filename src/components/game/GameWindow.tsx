import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { useFocusOnOpen, wrapTabInside } from "../design/dialogFocus";
import { KETCHUP, PLAYER, heldWeapon, ketchupPotSize } from "../../game";
import { useGameScoreboard } from "../../hooks/useGameScoreboard";
import { GameResult, saveBestScore } from "./bestScore";
import { BossBars } from "./BossBars";
import { GameBoosts } from "./GameBoosts";
import { GameHud } from "./GameHud";
import { EndScreen, StartScreen } from "./GameScreens";
import { GameStage } from "./GameStage";
import { KetchupPot } from "./KetchupPot";
import { MuteButton } from "./MuteButton";
import { UpgradesHeld } from "./UpgradesHeld";
import { createGameSound } from "./sound/gameSound";
import { openWebAudio } from "./sound/webAudio";
import { GameStats } from "./stats";

const STATS_AT_START: GameStats = { vitamins: 0, score: 0, wave: 0, burgers: PLAYER.startingBurgers, shotsLeft: KETCHUP.potSize, reloadPercent: null, boosts: [], bosses: [], isAutoShootingOn: false, sprintPercent: 100, upgrades: { multiShot: 0, blast: 0, sprint: 0, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0 }, pickleReturnSeconds: 0 };

export const GameWindow: React.FC<{ sessionCode?: string; onClose: () => void }> = ({ sessionCode, onClose }) => {
  const titleId = useId();
  const windowRef = useRef<HTMLDivElement>(null);
  const [isStarted, setIsStarted] = useState(false);
  // Change à chaque nouvelle partie : la scène repart de zéro.
  const [gameNumber, setGameNumber] = useState(0);
  const [stats, setStats] = useState(STATS_AT_START);
  const [result, setResult] = useState<GameResult | null>(null);

  const [sound] = useState(() => createGameSound(openWebAudio));
  const [isMuted, setIsMuted] = useState(sound.isMuted);

  const { scoreboard, startScoredGame, sendScore } = useGameScoreboard(sessionCode);

  useFocusOnOpen(windowRef);
  useEffect(() => sound.close, [sound]);

  const isGameInProgress = isStarted && !result;

  // Sur la fenêtre du navigateur : un clic dans la marge sort le focus de la fenêtre de jeu.
  // Pendant une partie, la boucle du jeu écoute Échap, pour la pause et la reprise.
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isGameInProgress) {
        onClose();
      }
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, isGameInProgress]);

  // Le focus va à la fenêtre : la barre d'espace ne doit presser aucun bouton pendant la partie.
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
    // En pleine partie, la barre d'espace ne doit pas presser ce bouton à nouveau.
    if (isGameInProgress) {
      windowRef.current?.focus();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Tab") {
      wrapTabInside(event);
    }
  };

  // Pendant une partie, le clic droit n'ouvre pas le menu du navigateur, parce qu'il lance un burger.
  const blockBrowserMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (isGameInProgress) {
      event.preventDefault();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] bg-ink/70 p-inside" onContextMenu={blockBrowserMenu}>
      <div
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={`relative flex h-full w-full select-none flex-col gap-tight p-tight text-left font-body text-body text-ink focus:outline-none ${BLOCK_CLASSES}`}
      >
        <div className="flex min-h-[2.5rem] flex-wrap items-center gap-section pl-tight pr-28">
          <h2 id={titleId} className="font-display text-heading">
            Frites contre légumes
          </h2>
          {isStarted && <GameHud {...stats} />}
        </div>
        <div data-testid="game-frame" className="relative min-h-0 flex-1 overflow-hidden rounded-block border-line border-ink bg-ink">
          <GameStage
            key={gameNumber}
            isStarted={isStarted}
            isEndScreenShown={result !== null}
            onStats={setStats}
            onEvents={sound.playEvents}
            onPauseChange={sound.setPaused}
            onGameOver={endGame}
            onQuit={onClose}
          >
            {isGameInProgress && <KetchupPot shotsLeft={stats.shotsLeft} reloadPercent={stats.reloadPercent} potSize={ketchupPotSize(stats.upgrades)} weapon={heldWeapon(stats.upgrades)} />}
            {isGameInProgress && <GameBoosts boosts={stats.boosts} doubleSauceLevel={stats.upgrades.doubleSauce} />}
            {isGameInProgress && <UpgradesHeld upgrades={stats.upgrades} pickleReturnSeconds={stats.pickleReturnSeconds} />}
            {isGameInProgress && stats.bosses.length > 0 && <BossBars bosses={stats.bosses} />}
          </GameStage>
          {!isStarted && <StartScreen onStart={start} />}
          {result && <EndScreen {...result} scoreboard={scoreboard} onReplay={replay} />}
        </div>
        {/* Le dernier contrôle de la fenêtre : à l'ouverture, le focus va au bouton Jouer. */}
        <div className="absolute right-tight top-tight flex gap-tight">
          <MuteButton isMuted={isMuted} onToggle={toggleMute} />
          <Button variant="secondary" shape="round" aria-label="Fermer le jeu" onClick={onClose}>
            ×
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
