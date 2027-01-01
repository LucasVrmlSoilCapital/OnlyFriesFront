import React, { useId } from "react";
import { WeaponKind } from "../../game";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { PALETTE } from "./draw/pen";
import { GameStats } from "./stats";
import { upgradeName } from "./upgradeTexts";

// À partir de ce nombre de tirs, le pot attire l'œil.
const FEW_SHOTS = 6;
const COUNT_CLASSES = "rounded-sticker border-line border-ink bg-paper px-inside";
// La largeur du pot fait les deux tiers de sa hauteur. La pastille du nombre prend au moins cette largeur, pour que le
// nombre reste au milieu du pot.
const POT_HEIGHT_VARIABLE_CLASSES = "[--pot-height:clamp(6rem,18vh,16rem)]";
const COUNT_MIN_WIDTH_CLASSES = "min-w-[calc(var(--pot-height)*2/3)]";

// Le corps du pot, sous son bec : son niveau y monte et y descend.
const BODY = "M30 40H70Q94 44 94 68V126Q94 146 74 146H26Q6 146 6 126V68Q6 44 30 40Z";

// La fourchette à frites, debout sur l'étiquette du pot.
const FRY_FORK = "M46 124L43 98L40 74H47L49 92H51L53 74H60L57 98L54 124Z";

type KetchupPotProps = Pick<GameStats, "shotsLeft" | "reloadPercent"> & {
  potSize: number;
  /** L'arme qui tire du pot, `null` tant que la mascotte tire le ketchup. */
  weapon: Exclude<WeaponKind, "fricadelle"> | null;
};

/**
 * Le ketchup qui reste, en grand pot au coin de la place : les jauges de l'en-tête sont trop discrètes pour lui.
 * Le nombre est au-dessus du pot : à côté, le bloc couvrirait la barre d'un boss sur un petit écran.
 */
export const KetchupPot: React.FC<KetchupPotProps> = ({ shotsLeft, reloadPercent, potSize, weapon }) => {
  const bodyId = useId();
  const isReloading = reloadPercent !== null;
  // Le rechargement remplit le pot à partir de ce qu'il restait.
  const shotsShown = isReloading ? shotsLeft + ((potSize - shotsLeft) * reloadPercent) / 100 : shotsLeft;
  const level = shotsShown / potSize;
  const isLow = !isReloading && shotsLeft <= FEW_SHOTS;

  return (
    // Sur téléphone, le titre du choix est sur le dessin : le nombre de tirs se verrait à travers lui.
    <div
      data-testid="ketchup-pot"
      className={`${POT_HEIGHT_VARIABLE_CLASSES} max-sm:group-data-[choice]:invisible pointer-events-none absolute bottom-between right-between flex origin-bottom-right flex-col items-end gap-tight font-display ${isLow ? "motion-safe:animate-ketchup-low" : ""}`}
    >
      {/* Le niveau dit déjà le nombre de tirs à un lecteur d'écran. */}
      {/* La pastille penchée et le grand chiffre préviennent aussi qui a coupé les animations. */}
      <p aria-hidden="true" className={`${COUNT_MIN_WIDTH_CLASSES} text-center text-title shadow-hard-sm ${isLow ? `${STICKER_CLASSES} text-action` : COUNT_CLASSES}`}>
        {isReloading ? "Recharge…" : shotsLeft}
      </p>
      <span
        role="meter"
        aria-label={weapon ? upgradeName(weapon, 1) : "Ketchup"}
        aria-valuemin={0}
        aria-valuemax={potSize}
        aria-valuenow={shotsLeft}
        aria-valuetext={isReloading ? "Recharge en cours" : undefined}
        className="block"
      >
        <svg aria-hidden="true" viewBox="0 0 100 150" className="h-[var(--pot-height)] w-auto stroke-ink" strokeWidth="5" strokeLinejoin="round">
          <clipPath id={bodyId}>
            <path d={BODY} />
          </clipPath>
          <path d="M42 22L47 3H53L58 22Z" fill={PALETTE.block} />
          <rect x="31" y="20" width="38" height="21" rx="5" fill={PALETTE.block} />
          <path d={BODY} fill={PALETTE.paper} />
          <g clipPath={`url(#${bodyId})`} stroke="none">
            <rect
              data-testid="ketchup-level"
              x="0"
              y="40"
              width="100"
              height="106"
              fill={PALETTE.ketchup}
              className="origin-bottom transition-transform [transform-box:fill-box]"
              style={{ transform: `scaleY(${level})` }}
            />
          </g>
          <path d={BODY} fill="none" />
          <circle cx="50" cy="100" r="21" fill={PALETTE.block} />
          {weapon === "picAFrites" ? (
            <path data-testid="pot-label-fork" d={FRY_FORK} fill={PALETTE.cone} strokeWidth="3" transform="rotate(25 50 99)" />
          ) : (
            <>
              <circle cx="50" cy="103" r="11" fill={PALETTE.ketchup} strokeWidth="3" />
              <path d="M43 92l7 4l7 -4M50 96v-7" fill="none" stroke={PALETTE.leaf} strokeWidth="4" strokeLinecap="round" />
            </>
          )}
        </svg>
      </span>
    </div>
  );
};
