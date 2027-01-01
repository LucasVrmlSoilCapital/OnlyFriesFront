import React from "react";
import { useTranslation } from "react-i18next";
import { Cone, RestPoseFries } from "./bintjeParts";

// The drawing of public/mascot/welcome.svg, written into the page to animate one of its groups.
export const WelcomeMascot: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useTranslation();

  return (
    <svg
      role="img"
      aria-label={t("common.mascot.waving")}
      className={className}
      viewBox="-30 0 320 300"
      fill="none"
      stroke="#34190A"
      strokeWidth="7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="130" cy="290" rx="52" ry="7" fill="#34190A" fillOpacity=".16" stroke="none"/>
      <RestPoseFries />
      <Cone />
      <g><g><path d="M90 190q9 -13 18 0" strokeWidth="5.5"/></g><g><path d="M140 190q9 -13 18 0" strokeWidth="5.5"/></g><ellipse cx="82" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><ellipse cx="166" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><path d="M110 199q14 22 28 0z" fill="#D42E17" strokeWidth="5"/></g>
      <g data-testid="arm-left"><path d="M90 228Q98 241 111 238" strokeWidth="31"/><path d="M90 228Q98 241 111 238" stroke="#F2941C" strokeWidth="17"/></g>
      <g data-testid="arm-right" className="origin-[180px_230px] motion-safe:animate-arm-wave"><path d="M180 230Q198 227 207 211" strokeWidth="32"/><path d="M180 230Q198 227 207 211" stroke="#F2941C" strokeWidth="18"/></g>
      <g><path d="M209.9 183.0A25 25 0 0 1 225.7 189.4" strokeWidth="4.5"/><path d="M214.5 173.4A35 35 0 0 1 229.1 179.3" strokeWidth="4.5"/><path d="M233.8 204.5A25 25 0 0 1 230.2 221.2" strokeWidth="4.5"/><path d="M244.0 207.4A35 35 0 0 1 240.7 222.8" strokeWidth="4.5"/></g>
    </svg>
  );
};
