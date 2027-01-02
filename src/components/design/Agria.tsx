import React from "react";
import { useTranslation } from "react-i18next";
import colors from "../../config/colors.json";
import { BINTJE_COLORS } from "./bintjeParts";

// The colors of Agria's skin and flesh, not in colors.json.
const AGRIA_COLORS = {
  skin: "#C9974F",
  speckle: "#94682F",
  peeled: "#F6E2A6",
};

const BODY_PATH =
  "M118 63C142 52 170 59 184 65C216 72 241 102 244 140C247 163 234 178 239 198C243 214 249 224 243 243C247 278 206 302 164 297C154 304 140 296 128 298C90 297 58 270 61 228C61 208 78 190 71 170C66 157 58 146 61 126C62 96 86 70 118 63Z";

const SPECKLES = [
  { x: 86, y: 108, radius: 5 },
  { x: 99, y: 95, radius: 2.5 },
  { x: 76, y: 130, radius: 2.5 },
  { x: 150, y: 101, radius: 3 },
  { x: 226, y: 178, radius: 4.5 },
  { x: 220, y: 188, radius: 3.5 },
  { x: 218, y: 142, radius: 2.5 },
  { x: 160, y: 188, radius: 2.5 },
  { x: 82, y: 246, radius: 3 },
  { x: 232, y: 252, radius: 3.5 },
];

// The "eyes" of the potato: a dimple and its sprout.
const DIMPLES = [
  { x: 76, y: 158 },
  { x: 184, y: 96 },
  { x: 88, y: 184 },
];

// The owner of the friterie, a whole potato, with an apron and a paper hat.
// The bottom of the body is cut off: to be placed on an edge that hides it.
export const Agria: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <svg
      role="img"
      aria-label={t("game.upgradeChoice.agria")}
      className={className}
      viewBox="46 16 212 270"
      fill="none"
      stroke={colors.ink}
      strokeWidth="7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <clipPath id="agria-body">
        <path d={BODY_PATH} />
      </clipPath>
      <path d={BODY_PATH} fill={AGRIA_COLORS.skin} />
      <g fill={AGRIA_COLORS.speckle} stroke="none">
        {SPECKLES.map(({ x, y, radius }) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={radius} />
        ))}
      </g>
      {DIMPLES.map(({ x, y }) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path d="M-7 0q7 6 14 -1" stroke={AGRIA_COLORS.speckle} strokeWidth="4.5" />
          <circle cx="0" cy="-3" r="2.2" fill={colors.ink} stroke="none" />
        </g>
      ))}
      {/* The part peeled with a knife, with straight edges. */}
      <path d="M200 92L222 102L236 124L238 156L223 150L211 134L202 114Z" fill={AGRIA_COLORS.peeled} strokeWidth="5" />
      <path d="M212 104L224 128L229 146" stroke={AGRIA_COLORS.speckle} strokeWidth="3" />
      <g clipPath="url(#agria-body)">
        <rect x="40" y="234" width="230" height="90" fill={colors.action} strokeWidth="6" />
        <rect x="130" y="254" width="44" height="27" rx="6" fill={colors.paper} strokeWidth="5" />
      </g>
      <path d={BODY_PATH} />
      <g fill={BINTJE_COLORS.cheek} stroke="none">
        <ellipse cx="104" cy="154" rx="11" ry="7" />
        <ellipse cx="200" cy="154" rx="11" ry="7" />
      </g>
      {/* Sourcils froncés, paupières à demi baissées et moue. */}
      <path d="M106 119l29 10M198 119l-29 10" />
      <path d="M111 138h23M170 138h23" strokeWidth="5.5" />
      <g fill={colors.ink} stroke="none">
        <circle cx="123" cy="144" r="5" />
        <circle cx="181" cy="144" r="5" />
      </g>
      <path d="M139 166q13 -9 26 0" strokeWidth="5.5" />
      {/* The crossed arms: the back one, then the front one with its hand resting on it. */}
      <path d="M238 210Q162 256 94 226" strokeWidth="31" />
      <path d="M238 210Q162 256 94 226" stroke={AGRIA_COLORS.skin} strokeWidth="17" />
      <path d="M66 210Q140 254 212 224" strokeWidth="31" />
      <path d="M66 210Q140 254 212 224" stroke={AGRIA_COLORS.skin} strokeWidth="17" />
      <ellipse cx="214" cy="222" rx="17" ry="13" transform="rotate(-22 214 222)" fill={AGRIA_COLORS.skin} strokeWidth="6" />
      <path d="M216 217l11 -2M218 226l10 -2" strokeWidth="4" />
      {/* The paper hat. */}
      <path d="M96 79L106 34Q146 18 190 29L204 73Q150 57 96 79Z" fill={colors.paper} />
      <path d="M100 66Q150 47 200 61" stroke={colors.action} strokeWidth="6" />
    </svg>
  );
};
