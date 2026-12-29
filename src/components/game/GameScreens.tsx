import React from "react";
import { getDiagnosis } from "../../game";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { GameResult } from "./bestScore";
import { EndScoreboard } from "./EndScoreboard";

const CARD_CLASSES = `m-auto max-h-full space-y-tight overflow-y-auto p-between text-center ${BLOCK_CLASSES}`;
const OVERLAY_CLASSES = "absolute inset-0 flex p-inside";

const CONTROLS = [
  "Flèches ou ZQSD : se déplacer",
  "Maj (Shift) tenue : sprinter",
  "Souris : viser",
  "Clic : tirer du ketchup",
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

export const EndScreen: React.FC<EndScreenProps> = ({ score, bestScore, isRecord, scoreboard, onReplay }) => (
  <div className={`bg-ink/30 ${OVERLAY_CLASSES}`}>
    <div data-testid="game-end-screen" className={`w-full max-w-xl !mr-inside ${CARD_CLASSES}`}>
      <p className="font-display text-title uppercase">Overdose de vitamines !</p>
      <p className="text-note">Les légumes vous ont eu.</p>
      <p className="font-display text-heading">
        Score de cholestérol : <span className="text-action">{score}</span>
      </p>
      <p>Votre cholestérol :</p>
      <p className="-rotate-2 rounded-sticker border-line border-ink bg-page px-inside py-tight font-display text-heading shadow-hard-sm">
        {getDiagnosis(score)}
      </p>
      <p className="pt-tight">{`${isRecord ? "Nouveau record ! " : ""}Meilleur score : ${bestScore}`}</p>
      <Button onClick={onReplay} autoFocus>
        Rejouer
      </Button>
      {/* Sous le bouton : sur un écran bas, le focus ne fait pas défiler le score hors de vue. */}
      <EndScoreboard scoreboard={scoreboard} />
    </div>
  </div>
);
