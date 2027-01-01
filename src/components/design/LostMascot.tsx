import React from "react";
import { useTranslation } from "react-i18next";
import { Cone } from "./bintjeParts";

// The drawing of public/mascot/lost.svg, written into the page to animate one of its groups.
export const LostMascot: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <svg
      role="img"
      aria-label={t("common.mascot.lost")}
      className={className}
      viewBox="-30 0 320 300"
      fill="none"
      stroke="#34190A"
      strokeWidth="7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="130" cy="290" rx="52" ry="7" fill="#34190A" fillOpacity=".16" stroke="none"/>
      <g>
      <g transform="translate(72 150) rotate(-48)"><rect x="-14.0" y="-84" width="28" height="104" rx="9" fill="#FFB627"/><path d="M-6 -69v21" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(188 150) rotate(38)"><rect x="-14.0" y="-76" width="28" height="96" rx="9" fill="#FFB627"/><path d="M-6 -61v19" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(102 150) rotate(6)"><rect x="-16.0" y="-122" width="32" height="142" rx="9" fill="#FFB627"/><path d="M-6 -107v31" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(150 150) rotate(-16)"><rect x="-16.0" y="-126" width="32" height="146" rx="9" fill="#FFB627"/><path d="M-6 -111v32" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(128 150) rotate(22)"><rect x="-15.0" y="-96" width="30" height="116" rx="9" fill="#FFB627"/><path d="M-6 -81v24" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(88 152) rotate(-24)"><rect x="-14.0" y="-60" width="28" height="80" rx="9" fill="#FFB627"/><path d="M-6 -45v15" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(170 152) rotate(26)"><rect x="-14.0" y="-66" width="28" height="86" rx="9" fill="#FFB627"/><path d="M-6 -51v17" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(124 154) rotate(-6)"><rect x="-15.0" y="-74" width="30" height="94" rx="9" fill="#FFB627"/><path d="M-6 -59v19" stroke="#FFDB80" strokeWidth="5"/></g>
      </g>
      <Cone />
      <g><g><circle cx="96" cy="189" r="9.5" fill="#34190A" stroke="none"/><circle cx="91.0" cy="185.0" r="3.4" fill="#fff" stroke="none"/><circle cx="97.2" cy="191.8" r="1.6" fill="#fff" stroke="none"/></g><g><circle cx="146" cy="189" r="9.5" fill="#34190A" stroke="none"/><circle cx="141.0" cy="185.0" r="3.4" fill="#fff" stroke="none"/><circle cx="147.2" cy="191.8" r="1.6" fill="#fff" stroke="none"/></g><ellipse cx="82" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><ellipse cx="166" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><path d="M113 205q5.5 -6 11 0t11 0" strokeWidth="5.5"/></g>
      <g><path d="M84 228Q62 232 54 214" strokeWidth="32"/><path d="M84 228Q62 232 54 214" stroke="#F2941C" strokeWidth="18"/></g>
      <g><path d="M176 228Q198 232 206 214" strokeWidth="32"/><path d="M176 228Q198 232 206 214" stroke="#F2941C" strokeWidth="18"/></g>
      <g
        data-testid="question-mark"
        strokeWidth="7"
        className="origin-[246px_78px] motion-safe:animate-question-mark-tilt"
      ><path d="M232 42q0 -16 14 -16q14 0 14 13q0 9 -10 13q-4 2 -4 9"/><path d="M246 78v.5" strokeWidth="9"/></g>
    </svg>
  );
};
