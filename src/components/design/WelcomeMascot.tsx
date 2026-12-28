import React from "react";

// Le dessin de public/mascot/welcome.svg, écrit dans la page pour animer un de ses groupes.
export const WelcomeMascot: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    role="img"
    aria-label="La mascotte salue de la main"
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
    <g transform="translate(70 150) rotate(-30)"><rect x="-14.0" y="-82" width="28" height="102" rx="9" fill="#FFB627"/><path d="M-6 -67v21" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(186 150) rotate(21)"><rect x="-14.0" y="-100" width="28" height="120" rx="9" fill="#FFB627"/><path d="M-6 -85v26" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(98 150) rotate(-15)"><rect x="-16.0" y="-130" width="32" height="150" rx="9" fill="#FFB627"/><path d="M-6 -115v33" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(128 150) rotate(-4)"><rect x="-15.0" y="-108" width="30" height="128" rx="9" fill="#FFB627"/><path d="M-6 -93v28" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(158 150) rotate(7)"><rect x="-17.0" y="-128" width="34" height="148" rx="9" fill="#FFB627"/><path d="M-7 -113v33" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(84 152) rotate(-21)"><rect x="-14.0" y="-62" width="28" height="82" rx="9" fill="#FFB627"/><path d="M-6 -47v16" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(172 152) rotate(15)"><rect x="-15.0" y="-80" width="30" height="100" rx="9" fill="#FFB627"/><path d="M-6 -65v20" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(114 154) rotate(-8)"><rect x="-16.0" y="-90" width="32" height="110" rx="9" fill="#FFB627"/><path d="M-6 -75v23" stroke="#FFDB80" strokeWidth="5"/></g>
    <g transform="translate(144 154) rotate(3)"><rect x="-14.0" y="-66" width="28" height="86" rx="9" fill="#FFB627"/><path d="M-6 -51v17" stroke="#FFDB80" strokeWidth="5"/></g>
    </g>
    <path d="M48 136Q130 160 212 136Q196 206 142 276Q130 290 118 276Q64 206 48 136Z" fill="#E8BE86"/>
    <path d="M176 148Q160 216 124 280" strokeWidth="5" strokeOpacity=".55"/>
    <g><g><path d="M90 190q9 -13 18 0" strokeWidth="5.5"/></g><g><path d="M140 190q9 -13 18 0" strokeWidth="5.5"/></g><ellipse cx="82" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><ellipse cx="166" cy="205" rx="11" ry="7" fill="#F2866B" stroke="none"/><path d="M110 199q14 22 28 0z" fill="#D42E17" strokeWidth="5"/></g>
    <g data-testid="arm-left"><path d="M90 228Q98 241 111 238" strokeWidth="31"/><path d="M90 228Q98 241 111 238" stroke="#F2941C" strokeWidth="17"/></g>
    <g data-testid="arm-right" className="origin-[180px_230px] motion-safe:animate-arm-wave"><path d="M180 230Q198 227 207 211" strokeWidth="32"/><path d="M180 230Q198 227 207 211" stroke="#F2941C" strokeWidth="18"/></g>
    <g><path d="M209.9 183.0A25 25 0 0 1 225.7 189.4" strokeWidth="4.5"/><path d="M214.5 173.4A35 35 0 0 1 229.1 179.3" strokeWidth="4.5"/><path d="M233.8 204.5A25 25 0 0 1 230.2 221.2" strokeWidth="4.5"/><path d="M244.0 207.4A35 35 0 0 1 240.7 222.8" strokeWidth="4.5"/></g>
  </svg>
);
