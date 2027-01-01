import React from "react";
import { getDiagnosis } from "../../game";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { beatsPlayerBest, GameResult } from "./bestScore";
import { EndScoreboard } from "./EndScoreboard";
import { FullScoreboard } from "./FullScoreboard";

const CARD_CLASSES = `m-auto max-h-full space-y-tight overflow-y-auto p-between text-center ${BLOCK_CLASSES}`;
const OVERLAY_CLASSES = "absolute inset-0 flex p-inside";

const CONTROLS = [
  "Flèches ou ZQSD : se déplacer",
  "Maj (Shift) tenue : sprinter",
  "Souris : viser",
  "Clic : tirer du ketchup",
  "R : recharger le pot de ketchup",
  "Clic droit ou barre d'espace : lancer un burger",
  "E : tir automatique, pour jouer sans souris",
  "Échap : mettre en pause",
];

export const StartScreen: React.FC<{ onStart: () => void }> = ({ onStart }) => (
  // La carte est à droite : la mascotte reste visible au milieu de la place.
  <div className={OVERLAY_CLASSES}>
    <div className={`w-full max-w-sm !mr-inside ${CARD_CLASSES}`}>
      <p className="font-display text-heading">Les légumes attaquent la friterie !</p>
      <p className="text-note">
        Leurs coups remplissent votre barre de vitamines. Quand elle est pleine, vous êtes en bonne santé : c'est perdu.
      </p>
      <ul className="space-y-tight text-left">
        {CONTROLS.map((control) => (
          <li key={control} className="rounded-sticker border-line border-ink bg-paper px-inside py-tight">
            {control}
          </li>
        ))}
      </ul>
      <Button onClick={onStart}>Jouer</Button>
    </div>
  </div>
);

type EndScreenProps = GameResult & { scoreboard: ScoreboardState; onReplay: () => void };

export const EndScreen: React.FC<EndScreenProps> = ({ scoreboard, onReplay, ...result }) => {
  const { score, bestScore } = result;
  const isPlayerRecord = beatsPlayerBest(result, scoreboard);

  return (
    <div className={`bg-ink/30 ${OVERLAY_CLASSES}`}>
      <div data-testid="game-end-screen" className={`flex w-full max-w-2xl flex-col !mr-inside ${CARD_CLASSES}`}>
        <p className="font-display text-title uppercase">Overdose de vitamines !</p>
        <div>
          <p className="font-display">Cholestérol</p>
          <div className="relative mx-auto w-fit">
            <p className="font-display text-figure text-action">{score}</p>
            {isPlayerRecord && <p className={`absolute left-full top-0 whitespace-nowrap ${STICKER_CLASSES}`}>Nouveau record !</p>}
          </div>
        </div>
        <p className="-rotate-2 rounded-sticker border-line border-ink bg-page px-inside py-tight font-display text-heading shadow-hard-sm">
          {getDiagnosis(score)}
        </p>
        {/* Sur un écran bas, seuls les classements défilent : le score et le bouton restent en vue. */}
        <div className="min-h-0 overflow-y-auto pt-tight">
          <EndScoreboard scoreboard={scoreboard} bestScore={bestScore} />
        </div>
        <div className="flex justify-center gap-tight">
          {/* Demandé après l'envoi du score : le classement complet compte la partie qui finit. */}
          {scoreboard.status !== "sending" && <FullScoreboard />}
          <Button onClick={onReplay} autoFocus>
            Rejouer
          </Button>
        </div>
      </div>
    </div>
  );
};
