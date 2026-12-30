import React from "react";
import colors from "../../config/colors.json";

/** Les couleurs du reflet des frites, du cornet et des joues de Bintje, absentes de colors.json. */
export const BINTJE_COLORS = {
  fryLight: "#FFDB80",
  cone: "#E8BE86",
  cheek: "#F2866B",
};

/** Les frites de la pose au repos. À dessiner avant le cornet, parce qu'il cache leur pied. */
export const RestPoseFries: React.FC = () => (
  <g>
    <g transform="translate(70 150) rotate(-30)"><rect x="-14.0" y="-82" width="28" height="102" rx="9" fill={colors.fry}/><path d="M-6 -67v21" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(186 150) rotate(21)"><rect x="-14.0" y="-100" width="28" height="120" rx="9" fill={colors.fry}/><path d="M-6 -85v26" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(98 150) rotate(-15)"><rect x="-16.0" y="-130" width="32" height="150" rx="9" fill={colors.fry}/><path d="M-6 -115v33" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(128 150) rotate(-4)"><rect x="-15.0" y="-108" width="30" height="128" rx="9" fill={colors.fry}/><path d="M-6 -93v28" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(158 150) rotate(7)"><rect x="-17.0" y="-128" width="34" height="148" rx="9" fill={colors.fry}/><path d="M-7 -113v33" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(84 152) rotate(-21)"><rect x="-14.0" y="-62" width="28" height="82" rx="9" fill={colors.fry}/><path d="M-6 -47v16" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(172 152) rotate(15)"><rect x="-15.0" y="-80" width="30" height="100" rx="9" fill={colors.fry}/><path d="M-6 -65v20" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(114 154) rotate(-8)"><rect x="-16.0" y="-90" width="32" height="110" rx="9" fill={colors.fry}/><path d="M-6 -75v23" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
    <g transform="translate(144 154) rotate(3)"><rect x="-14.0" y="-66" width="28" height="86" rx="9" fill={colors.fry}/><path d="M-6 -51v17" stroke={BINTJE_COLORS.fryLight} strokeWidth="5"/></g>
  </g>
);

/** Le cornet et son pli. */
export const Cone: React.FC = () => (
  <>
    <path d="M48 136Q130 160 212 136Q196 206 142 276Q130 290 118 276Q64 206 48 136Z" fill={BINTJE_COLORS.cone}/>
    <path d="M176 148Q160 216 124 280" strokeWidth="5" strokeOpacity=".55"/>
  </>
);
