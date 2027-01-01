import React from "react";
import { useTranslation } from "react-i18next";
import { Cone } from "./bintjeParts";

// The drawing of public/mascot/asleep.svg, written into the page to animate one of its groups.
export const AsleepMascot: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <svg
      role="img"
      aria-label={t("common.mascot.asleep")}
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
      <g transform="translate(78 150) rotate(10)"><rect x="-14.0" y="-80" width="28" height="100" rx="9" fill="#FFB627"/><path d="M-6 -65v20" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(104 150) rotate(16)"><rect x="-16.0" y="-112" width="32" height="132" rx="9" fill="#FFB627"/><path d="M-6 -97v29" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(132 150) rotate(20)"><rect x="-15.0" y="-118" width="30" height="138" rx="9" fill="#FFB627"/><path d="M-6 -103v30" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(160 150) rotate(24)"><rect x="-16.0" y="-110" width="32" height="130" rx="9" fill="#FFB627"/><path d="M-6 -95v28" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(186 150) rotate(30)"><rect x="-14.0" y="-84" width="28" height="104" rx="9" fill="#FFB627"/><path d="M-6 -69v21" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(92 152) rotate(14)"><rect x="-14.0" y="-60" width="28" height="80" rx="9" fill="#FFB627"/><path d="M-6 -45v15" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(120 154) rotate(20)"><rect x="-15.0" y="-76" width="30" height="96" rx="9" fill="#FFB627"/><path d="M-6 -61v19" stroke="#FFDB80" strokeWidth="5"/></g>
      <g transform="translate(150 154) rotate(24)"><rect x="-14.0" y="-70" width="28" height="90" rx="9" fill="#FFB627"/><path d="M-6 -55v18" stroke="#FFDB80" strokeWidth="5"/></g>
      </g>
      <Cone />
      <g><g><path d="M90 189q9 9 18 0" strokeWidth="5.5"/></g><g><path d="M140 189q9 9 18 0" strokeWidth="5.5"/></g><ellipse cx="82" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><ellipse cx="166" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><circle cx="124" cy="205" r="4.5" fill="#D42E17" strokeWidth="4.5"/></g>
      <g><path d="M90 228Q98 241 111 238" strokeWidth="31"/><path d="M90 228Q98 241 111 238" stroke="#F2941C" strokeWidth="17"/></g>
      <g><path d="M170 228Q162 241 149 238" strokeWidth="31"/><path d="M170 228Q162 241 149 238" stroke="#F2941C" strokeWidth="17"/></g>
      <g data-testid="zzz" className="motion-safe:animate-zzz-rise"><path d="M44 96h12l-12 14h12" strokeWidth="5.5"/><path d="M20 66h16l-16 19h16" strokeWidth="6.0"/><path d="M-10 28h21l-21 25h21" strokeWidth="6.6"/></g>
    </svg>
  );
};
