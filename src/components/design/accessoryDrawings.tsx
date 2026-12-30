import React from "react";
import type { AccessoryId } from "../../config/accessories";
import colors from "../../config/colors.json";
import { BINTJE_COLORS } from "./bintjeParts";

/** Le carré du dessin de Bintje montré dans le rond : le haut du cornet, le visage et les frites. */
export const DRAWING_FRAME = { x: 24, y: 50, size: 204 };

const BEARD_BROWN = "#9A5B2C";
const BUBBLE_PINK = "#F58FB0";
const ONION_GOLD = "#F2941C";
// Un nombre impair : une bande rouge à chaque bord.
const AWNING_STRIPE_COUNT = 9;
const AWNING_STRIPE_WIDTH = DRAWING_FRAME.size / AWNING_STRIPE_COUNT;

const Background: React.FC<{ color: string }> = ({ color }) => (
  <rect x={DRAWING_FRAME.x} y={DRAWING_FRAME.y} width={DRAWING_FRAME.size} height={DRAWING_FRAME.size} fill={color} stroke="none" />
);

// Les rayures rouges de l'auvent de la barre du haut, sur le fond crème.
const Awning: React.FC = () => (
  <>
    <Background color={colors.block} />
    {Array.from({ length: Math.ceil(AWNING_STRIPE_COUNT / 2) }, (_, redStripeIndex) => (
      <rect
        key={redStripeIndex}
        x={DRAWING_FRAME.x + 2 * redStripeIndex * AWNING_STRIPE_WIDTH}
        y={DRAWING_FRAME.y}
        width={AWNING_STRIPE_WIDTH}
        height={DRAWING_FRAME.size}
        fill={colors.action}
        stroke="none"
      />
    ))}
  </>
);

// Chaque accessoire est dessiné dans le repère de la tête : les yeux sont en (99, 190) et (149, 190), la bouche en (124, 204).
export const ACCESSORY_DRAWINGS: Record<AccessoryId, React.ReactNode> = {
  "paper-hat": (
    <g transform="rotate(-7 126 118)">
      <path d="M68 132Q126 116 186 132L170 86Q124 68 86 90Z" fill="#fff" />
      <path d="M73 118Q126 104 181 118" stroke={colors.action} strokeWidth="11" />
      <path d="M68 132Q126 116 186 132" />
    </g>
  ),
  crown: (
    <>
      <path d="M77 132L70 82L101 108L126 70L151 108L182 82L175 132Q126 146 77 132Z" fill={colors.action} />
      <path d="M81 119Q126 131 171 119" stroke={colors.page} strokeWidth="7" />
      <circle cx="70" cy="82" r="8" fill={colors.page} strokeWidth="5" />
      <circle cx="126" cy="70" r="8" fill={colors.page} strokeWidth="5" />
      <circle cx="182" cy="82" r="8" fill={colors.page} strokeWidth="5" />
    </>
  ),
  "belgian-flag": (
    <g transform="rotate(8 134 110)">
      <path d="M134 140V72" strokeWidth="14" />
      <path d="M134 138V74" stroke="#fff" strokeWidth="5" />
      <rect x="138" y="70" width="17" height="38" fill={colors.ink} stroke="none" />
      <rect x="155" y="70" width="17" height="38" fill={colors.page} stroke="none" />
      <rect x="172" y="70" width="17" height="38" fill={colors.action} stroke="none" />
      <rect x="138" y="70" width="51" height="38" />
    </g>
  ),
  "ketchup-splash": (
    <>
      <path
        d="M68 116C52 96 72 82 92 88C92 66 120 60 132 78C148 62 178 70 172 90C196 86 204 114 186 122C176 128 172 118 164 122V140C164 156 146 156 146 140V128C138 120 130 122 124 130C118 142 104 140 104 128C100 118 94 118 90 126C84 138 72 132 68 116Z"
        fill={colors.action}
      />
      <path d="M84 100Q92 92 102 94M138 80Q150 75 160 82" stroke="#fff" strokeWidth="6" />
      <circle cx="56" cy="140" r="7" fill={colors.action} strokeWidth="5" />
      <circle cx="194" cy="142" r="8" fill={colors.action} strokeWidth="5" />
    </>
  ),
  "onion-ring-glasses": (
    <>
      <path d="M118 188h12" strokeWidth="9" />
      {[99, 149].map((centerX) => (
        <React.Fragment key={centerX}>
          <circle cx={centerX} cy="190" r="20" strokeWidth="19" />
          <circle cx={centerX} cy="190" r="20" stroke={ONION_GOLD} strokeWidth="9" />
        </React.Fragment>
      ))}
    </>
  ),
  sunglasses: (
    <>
      <path d="M72 180L54 170M176 180L194 170M118 182Q124 176 130 182" />
      <path d="M72 175H119V188Q117 212 96 212Q74 212 72 188Z" fill={colors.ink} />
      <path d="M129 175H176V188Q174 212 152 212Q131 212 129 188Z" fill={colors.ink} />
      <path d="M82 190L92 182M139 190L149 182" stroke="#fff" strokeWidth="6" />
    </>
  ),
  "heart-glasses": (
    <>
      <path d="M118 184Q124 178 130 184" />
      <path d="M96 216C58 194 66 166 82 168Q92 168 96 178Q100 168 110 168C126 166 134 194 96 216Z" fill={colors.action} />
      <path d="M152 216C114 194 122 166 138 168Q148 168 152 178Q156 168 166 168C182 166 190 194 152 216Z" fill={colors.action} />
      <path d="M79 182Q81 176 87 176M135 182Q137 176 143 176" stroke="#fff" strokeWidth="5" />
    </>
  ),
  "diving-mask": (
    <>
      <path d="M176 188Q201 190 201 166V106" strokeWidth="21" />
      <path d="M176 188Q201 190 201 166V106" stroke={colors.action} strokeWidth="9" />
      <path d="M70 184L52 176" strokeWidth="13" />
      <rect x="72" y="171" width="104" height="34" rx="17" fill="#fff" fillOpacity=".3" strokeWidth="17" />
      <rect x="72" y="171" width="104" height="34" rx="17" stroke={colors.ok} strokeWidth="8" />
      <path d="M84 180L94 176" stroke="#fff" strokeWidth="5" />
      {/* Le masque couvre la bouche : Bintje sourit juste dessous. */}
      <path d="M115 219q9 10 18 0" strokeWidth="5.5" />
    </>
  ),
  moustache: (
    <path
      d="M124 207C133 198 147 201 153 210C160 220 172 217 173 205C187 219 171 236 154 231C141 228 131 223 124 218C117 223 107 228 94 231C77 236 61 219 75 205C76 217 88 220 95 210C101 201 115 198 124 207Z"
      fill={colors.ink}
      strokeWidth="4"
    />
  ),
  beard: (
    <>
      <path
        d="M66 204Q76 220 94 214Q108 196 124 201Q140 196 154 214Q172 220 182 204Q188 230 166 236Q164 252 144 248Q126 262 106 248Q84 252 82 236Q60 230 66 204Z"
        fill={BEARD_BROWN}
      />
      <path d="M108 211Q124 207 140 211Q138 231 124 231Q110 231 108 211Z" fill={colors.ink} strokeWidth="4" />
      <ellipse cx="124" cy="225" rx="8" ry="4" fill={BINTJE_COLORS.cheek} stroke="none" />
    </>
  ),
  "fry-in-mouth": (
    <g transform="translate(127 212) rotate(18)">
      <rect x="0" y="-12" width="66" height="24" rx="8" fill={colors.fry} />
      <path d="M32 -3h22" stroke={BINTJE_COLORS.fryLight} strokeWidth="6" />
    </g>
  ),
  "bubble-gum": (
    <>
      <circle cx="124" cy="224" r="24" fill={BUBBLE_PINK} />
      <path d="M109 220Q111 210 121 208" stroke="#fff" strokeWidth="7" />
    </>
  ),
  "yellow-background": <Background color={colors.page} />,
  "red-background": <Background color={colors.action} />,
  "green-background": <Background color={colors.ok} />,
  "awning-background": <Awning />,
};
