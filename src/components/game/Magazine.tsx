import React from "react";
import { WeaponKind } from "../../game";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { ForkPackDrawing } from "./ForkPackDrawing";
import { KetchupPotDrawing } from "./KetchupPotDrawing";
import { GameStats } from "./stats";
import { upgradeName } from "./upgradeTexts";
import { useTranslation } from "react-i18next";

// À partir de ce nombre de tirs, le chargeur attire l'œil.
const FEW_SHOTS = 6;
const COUNT_CLASSES = "rounded-sticker border-line border-ink bg-paper px-inside";
// La largeur du dessin fait les deux tiers de sa hauteur. La pastille du nombre prend au moins cette largeur, pour que le
// nombre reste au milieu du dessin.
const MAGAZINE_HEIGHT_VARIABLE_CLASSES = "[--magazine-height:clamp(6rem,18vh,16rem)]";
const COUNT_MIN_WIDTH_CLASSES = "min-w-[calc(var(--magazine-height)*2/3)]";

type MagazineProps = Pick<GameStats, "shotsLeft" | "reloadPercent"> & {
  magazineSize: number;
  /** L'arme qui tire avec un chargeur, `null` tant que la mascotte tire le ketchup. */
  weapon: Exclude<WeaponKind, "fricadelle"> | null;
};

/**
 * Les tirs qui restent, en grand au coin de la place : les jauges de l'en-tête sont trop discrètes pour eux.
 * Le nombre est au-dessus du dessin : à côté, le bloc couvrirait la barre d'un boss sur un petit écran.
 */
export const Magazine: React.FC<MagazineProps> = ({ shotsLeft, reloadPercent, magazineSize, weapon }) => {
  const { t } = useTranslation();
  const isReloading = reloadPercent !== null;
  // Le rechargement remplit le chargeur à partir de ce qu'il restait.
  const shotsShown = isReloading ? shotsLeft + ((magazineSize - shotsLeft) * reloadPercent) / 100 : shotsLeft;
  const level = shotsShown / magazineSize;
  const isLow = !isReloading && shotsLeft <= FEW_SHOTS;

  return (
    // Sur téléphone, le titre du choix est sur le dessin : le nombre de tirs se verrait à travers lui.
    <div
      data-testid="magazine"
      className={`${MAGAZINE_HEIGHT_VARIABLE_CLASSES} max-sm:group-data-[choice]:invisible pointer-events-none absolute bottom-between right-between flex origin-bottom-right flex-col items-end gap-tight font-display ${isLow ? "motion-safe:animate-magazine-low" : ""}`}
    >
      {/* Le niveau dit déjà le nombre de tirs à un lecteur d'écran. */}
      {/* La pastille penchée et le grand chiffre préviennent aussi qui a coupé les animations. */}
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
