import React from "react";
import { WeaponKind } from "../../game";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { ForkPackDrawing } from "./ForkPackDrawing";
import { KetchupPotDrawing } from "./KetchupPotDrawing";
import { GameStats } from "./stats";
import { upgradeName } from "./upgradeTexts";
import { useTranslation } from "react-i18next";

// From this number of shots, the magazine catches the eye.
const FEW_SHOTS = 6;
const COUNT_CLASSES = "rounded-sticker border-line border-ink bg-paper px-inside";
// The drawing's width is two thirds of its height. The number's badge takes at least this width, so that the
// number stays in the middle of the drawing.
const MAGAZINE_HEIGHT_VARIABLE_CLASSES = "[--magazine-height:clamp(6rem,18vh,16rem)]";
const COUNT_MIN_WIDTH_CLASSES = "min-w-[calc(var(--magazine-height)*2/3)]";

type MagazineProps = Pick<GameStats, "shotsLeft" | "reloadPercent"> & {
  magazineSize: number;
  /** The weapon that shoots with a magazine, `null` while the mascot shoots ketchup. */
  weapon: Exclude<WeaponKind, "fricadelle"> | null;
};

/**
 * The shots left, large in the corner of the square: the header meters are too discreet for them.
 * The number is above the drawing: beside it, the block would cover a boss bar on a small screen.
 */
export const Magazine: React.FC<MagazineProps> = ({ shotsLeft, reloadPercent, magazineSize, weapon }) => {
  const { t } = useTranslation();
  const isReloading = reloadPercent !== null;
  // The reload fills the magazine from what was left.
  const shotsShown = isReloading ? shotsLeft + ((magazineSize - shotsLeft) * reloadPercent) / 100 : shotsLeft;
  const level = shotsShown / magazineSize;
  const isLow = !isReloading && shotsLeft <= FEW_SHOTS;

  return (
    // On a phone, the choice title is on the drawing: the number of shots would show through it.
    <div
      data-testid="magazine"
      className={`${MAGAZINE_HEIGHT_VARIABLE_CLASSES} max-sm:group-data-[choice]:invisible pointer-events-none absolute bottom-between right-between flex origin-bottom-right flex-col items-end gap-tight font-display ${isLow ? "motion-safe:animate-magazine-low" : ""}`}
    >
      {/* The level already tells a screen reader the number of shots. */}
      {/* The tilted badge and the big digit also warn those who turned animations off. */}
      <p aria-hidden="true" className={`${COUNT_MIN_WIDTH_CLASSES} text-center text-title shadow-hard-sm ${isLow ? `${STICKER_CLASSES} text-action` : COUNT_CLASSES}`}>
        {isReloading ? t("game.ketchupPot.reloading") : shotsLeft}
      </p>
      <span
        role="meter"
        aria-label={weapon ? upgradeName(weapon, 1) : t("game.ketchupPot.label")}
        aria-valuemin={0}
        aria-valuemax={magazineSize}
        aria-valuenow={shotsLeft}
        aria-valuetext={isReloading ? t("game.ketchupPot.reloadingForScreenReader") : undefined}
        className="block"
      >
        {weapon === "picAFrites" ? <ForkPackDrawing level={level} /> : <KetchupPotDrawing level={level} />}
      </span>
    </div>
  );
};
