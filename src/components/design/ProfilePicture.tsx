import React from "react";
import colors from "../../config/colors.json";
import { wornAccessoriesOf } from "../../utils/wornAccessories";
import { ACCESSORY_DRAWINGS, DRAWING_FRAME } from "./accessoryDrawings";
import { BINTJE_COLORS, Cone, RestPoseFries } from "./bintjeParts";

export interface ProfilePictureProps {
  accessoryIds: readonly string[];
  // Without a label, the picture is decoration, hidden from screen readers: the text next to it names the person.
  label?: string;
  className?: string;
}

/** Bintje's head in a circle, with at most one accessory per group; an unknown id is ignored. */
export const ProfilePicture: React.FC<ProfilePictureProps> = ({ accessoryIds, label, className = "" }) => {
  const { background, face, eyewear, headwear } = wornAccessoriesOf(accessoryIds);
  // The face accessories go over the glasses: a bubble or a beard covers the bottom of the diving mask.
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

// The fries, the cone and the face of public/mascot/rest.svg.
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
