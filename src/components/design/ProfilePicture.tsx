import React from "react";
import colors from "../../config/colors.json";
import { wornAccessoriesOf } from "../../utils/wornAccessories";
import { ACCESSORY_DRAWINGS, DRAWING_FRAME } from "./accessoryDrawings";
import { BINTJE_COLORS, Cone, RestPoseFries } from "./bintjeParts";

export interface ProfilePictureProps {
  accessoryIds: readonly string[];
  // Sans libellé, l'image est un décor, caché aux lecteurs d'écran : le texte à côté d'elle nomme la personne.
  label?: string;
  className?: string;
}

/** La tête de Bintje dans un rond, avec un accessoire au plus par groupe ; un identifiant inconnu est ignoré. */
export const ProfilePicture: React.FC<ProfilePictureProps> = ({ accessoryIds, label, className = "" }) => {
  const { background, face, eyewear, headwear } = wornAccessoriesOf(accessoryIds);
  // Les accessoires du visage passent par-dessus les lunettes : une bulle ou une barbe couvre le bas du masque de plongée.
  const layersOverHead = [eyewear, face, headwear];

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block shrink-0 overflow-hidden rounded-full border-line border-ink bg-block ${className}`}
    >
      <svg
        aria-hidden="true"
        className="block h-full w-full"
        viewBox={`${DRAWING_FRAME.x} ${DRAWING_FRAME.y} ${DRAWING_FRAME.size} ${DRAWING_FRAME.size}`}
        fill="none"
        stroke={colors.ink}
        strokeWidth="7"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {background && <g data-testid={`layer-${background}`}>{ACCESSORY_DRAWINGS[background]}</g>}
        <Head />
        {layersOverHead.map(
          (id) =>
            id && (
              <g key={id} data-testid={`layer-${id}`}>
                {ACCESSORY_DRAWINGS[id]}
              </g>
            )
        )}
      </svg>
    </span>
  );
};

// Les frites, le cornet et le visage de public/mascot/rest.svg.
const Head: React.FC = () => (
  <g data-testid="layer-head">
    <RestPoseFries />
    <Cone />
    <circle cx="99" cy="190" r="9.5" fill={colors.ink} stroke="none"/>
    <circle cx="95.8" cy="186.6" r="3.4" fill="#fff" stroke="none"/>
    <circle cx="102.0" cy="193.4" r="1.6" fill="#fff" stroke="none"/>
    <circle cx="149" cy="190" r="9.5" fill={colors.ink} stroke="none"/>
    <circle cx="145.8" cy="186.6" r="3.4" fill="#fff" stroke="none"/>
    <circle cx="152.0" cy="193.4" r="1.6" fill="#fff" stroke="none"/>
    <ellipse cx="82" cy="205" rx="11" ry="7" fill={BINTJE_COLORS.cheek} stroke="none"/>
    <ellipse cx="166" cy="205" rx="11" ry="7" fill={BINTJE_COLORS.cheek} stroke="none"/>
    <path d="M115 201q9 10 18 0" strokeWidth="5.5"/>
  </g>
);
