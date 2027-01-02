import type { ParseKeys } from "i18next";
import React from "react";
import { getDiagnosisTier } from "../../game";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { beatsPlayerBest, GameResult } from "./bestScore";
import { EndScoreboard } from "./EndScoreboard";
import { FullScoreboard } from "./FullScoreboard";
import { useTranslation } from "react-i18next";
import { useMoveKeys } from "../../hooks/useMoveKeys";

const CARD_CLASSES = `m-auto max-h-full space-y-tight overflow-y-auto p-between text-center ${BLOCK_CLASSES}`;
const OVERLAY_CLASSES = "absolute inset-0 flex p-inside";

const CONTROL_TEXT_KEYS = [
  "game.controls.sprint",
  "game.controls.aim",
  "game.controls.shoot",
  "game.controls.reload",
  "game.controls.burger",
  "game.controls.autoShoot",
  "game.controls.pause",
] as const satisfies readonly ParseKeys[];

export const StartScreen: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const { t } = useTranslation();
  const moveKeys = useMoveKeys();
  const controls = [
    moveKeys ? t("game.controls.move", { keys: moveKeys }) : t("game.controls.moveEitherLayout"),
    ...CONTROL_TEXT_KEYS.map((key) => t(key)),
  ];

  return (
    // The card is on the right: the mascot stays visible in the middle of the square.
    <div className={OVERLAY_CLASSES}>
      <div className={`w-full max-w-sm !mr-inside ${CARD_CLASSES}`}>
        <p className="font-display text-heading">{t("game.startScreen.title")}</p>
        <p className="text-note">
          {t("game.startScreen.goal")}
        </p>
        <ul className="space-y-tight text-left text-note">
          {controls.map((control) => (
            <li key={control} className="rounded-sticker border-line border-ink bg-paper px-inside">
              {control}
            </li>
          ))}
        </ul>
        <Button onClick={onStart}>{t("game.startScreen.play")}</Button>
      </div>
    </div>
  );
};

type EndScreenProps = GameResult & { scoreboard: ScoreboardState; onReplay: () => void };

export const EndScreen: React.FC<EndScreenProps> = ({ scoreboard, onReplay, ...result }) => {
  const { t } = useTranslation();
  const { score, bestScore } = result;
  const isPlayerRecord = beatsPlayerBest(result, scoreboard);

  return (
    <div className={`bg-ink/30 ${OVERLAY_CLASSES}`}>
      <div data-testid="game-end-screen" className={`flex w-full max-w-2xl flex-col !mr-inside ${CARD_CLASSES}`}>
        <p className="font-display text-title uppercase">{t("game.endScreen.title")}</p>
        <div>
          <p className="font-display">{t("game.endScreen.score")}</p>
          <div className="relative mx-auto w-fit">
            <p className="font-display text-figure text-action">{score}</p>
            {isPlayerRecord && <p className={`absolute left-full top-0 whitespace-nowrap ${STICKER_CLASSES}`}>{t("game.endScreen.newRecord")}</p>}
          </div>
        </div>
        <p className="-rotate-2 rounded-sticker border-line border-ink bg-page px-inside py-tight font-display text-heading shadow-hard-sm">
          {t(`game.diagnoses.${getDiagnosisTier(score)}`)}
        </p>
        {/* On a low screen, only the scoreboards scroll: the score and the button stay in view. */}
        <div className="min-h-0 overflow-y-auto pt-tight">
          <EndScoreboard scoreboard={scoreboard} bestScore={bestScore} />
        </div>
        <div className="flex justify-center gap-tight">
          <FullScoreboard isScoreSending={scoreboard.status === "sending"} />
          <Button onClick={onReplay} autoFocus>
            {t("game.endScreen.replay")}
          </Button>
        </div>
      </div>
    </div>
  );
};
