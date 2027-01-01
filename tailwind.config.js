// Les couleurs, les espacements et les tailles de texte sont dans des fichiers à part : la page /design les lit aussi.
// La durée de la pastille « Copié ! » aussi : la barre du haut retire la pastille quand son fondu finit.
const colors = require('./src/config/colors.json');
const spacing = require('./src/config/spacing.json');
const textSizes = require('./src/config/textSizes.json');
const motion = require('./src/config/motion.json');

const fontSize = Object.fromEntries(
  Object.entries(textSizes).map(([name, { size, lineHeight }]) => [name, [size, { lineHeight }]])
);

// La hauteur de la barre du haut sur une page de session, mesurée à l'écran : le panier fixe commence juste dessous.
const TOP_BAR_HEIGHT = '98px';

// La marge au bord de la page est plus petite sur téléphone : une variable CSS la fait changer partout.
const addPageEdge = ({ addBase, theme }) => {
  addBase({
    ':root': { '--spacing-edge': spacing.edgeOnPhone },
    [`@media (min-width: ${theme('screens.sm')})`]: {
      ':root': { '--spacing-edge': spacing.steps.edge },
    },
  });
};

// Les rayures de l'auvent, puis son bord festonné : un demi-rond par rayure, cerné de la couleur ink.
const STRIPE_WIDTH = 44;
const STRIPE_PERIOD = 2 * STRIPE_WIDTH;
const SCALLOP_RADIUS = STRIPE_WIDTH / 2;
const SCALLOP_OUTLINE_WIDTH = 3;
// La hauteur du bord : celle du demi-rond, plus un peu d'air sous lui.
const TRIM_HEIGHT = 24;
// Un demi-pixel entre deux couleurs d'un dégradé évite un bord en escalier.
const COLOR_BLEND_WIDTH = 0.5;

const awning = `repeating-linear-gradient(90deg, ${colors.action} 0 ${STRIPE_WIDTH}px, ${colors.block} ${STRIPE_WIDTH}px ${STRIPE_PERIOD}px)`;
const scallop = (centerX, color) => {
  const fillRadius = SCALLOP_RADIUS - SCALLOP_OUTLINE_WIDTH;
  const outline = `${colors.ink} ${fillRadius + COLOR_BLEND_WIDTH}px ${SCALLOP_RADIUS}px`;

  return `radial-gradient(circle at ${centerX}px 0, ${color} ${fillRadius}px, ${outline}, transparent ${SCALLOP_RADIUS + COLOR_BLEND_WIDTH}px)`;
};
const awningTrim = `${scallop(SCALLOP_RADIUS, colors.action)}, ${scallop(STRIPE_WIDTH + SCALLOP_RADIUS, colors.block)}`;

const LINE_WIDTH = 2.5;
const HARD_SHADOW_OFFSET = 3;

// Le contour du ticket suit son bord déchiré : une bordure serait coupée par le masque,
// alors quatre ombres décalées le dessinent, et la cinquième fait l'ombre dure.
const receiptOutlineAndShadow = [
  `${LINE_WIDTH}px 0 0 ${colors.ink}`,
  `-${LINE_WIDTH}px 0 0 ${colors.ink}`,
  `0 ${LINE_WIDTH}px 0 ${colors.ink}`,
  `0 -${LINE_WIDTH}px 0 ${colors.ink}`,
  `${HARD_SHADOW_OFFSET}px ${HARD_SHADOW_OFFSET}px 0 ${colors.ink}`,
];

// Le bord déchiré : des dents découpées en bas par un masque.
const TOOTH_WIDTH = 16;
// Le dernier pixel de la boîte reste sans peinture et les dents finissent au-dessus : sinon, quand le bas du ticket
// tombe entre deux pixels, Chromium laisse sous les dents une rangée que le contour redessine en lignes.
const UNPAINTED_HEIGHT = 1;
const tornEdgeMask = `conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% top / ${TOOTH_WIDTH}px calc(100% - ${UNPAINTED_HEIGHT}px) repeat-x`;
const addTornEdge = ({ addUtilities }) => {
  addUtilities({
    '.torn-bottom': {
      'border-bottom': `${UNPAINTED_HEIGHT}px solid transparent`,
      'background-clip': 'padding-box',
      '-webkit-mask': tornEdgeMask,
      mask: tornEdgeMask,
    },
  });
};

// La confirmation d'une copie : le bloc s'enfonce, la pastille surgit un peu trop grande puis se pose, et s'efface avant de partir.
// Les animations bougent avec translate et scale, qui laissent à la pastille son inclinaison (transform).
const BLOCK_PRESS_DURATION = '250ms';
const STICKER_POP_DURATION = '300ms';
const stickerFade = `sticker-fade ${motion.copiedStickerDurationMs}ms forwards`;
const copyKeyframes = {
  'block-press': {
    '40%': { translate: `${HARD_SHADOW_OFFSET}px ${HARD_SHADOW_OFFSET}px`, boxShadow: `0 0 0 ${colors.ink}` },
  },
  'sticker-pop': {
    '0%': { scale: '0.3' },
    '70%': { scale: '1.15' },
    '100%': { scale: '1' },
  },
  'sticker-fade': {
    '0%, 80%': { opacity: '1' },
    '100%': { opacity: '0' },
  },
};
const copyAnimations = {
  'block-press': `block-press ${BLOCK_PRESS_DURATION} ease-out`,
  'sticker-fade': stickerFade,
  'sticker-pop-and-fade': `sticker-pop ${STICKER_POP_DURATION} ease-out, ${stickerFade}`,
};

// La confirmation d'un paiement : la mascotte grandit un peu trop puis se pose, et la pastille « Payé » surgit puis reste.
const MASCOT_BOUNCE_DURATION = '400ms';
const paymentKeyframes = {
  'mascot-bounce': {
    '0%': { scale: '0.85' },
    '60%': { scale: '1.1' },
    '100%': { scale: '1' },
  },
};
const paymentAnimations = {
  'mascot-bounce': `mascot-bounce ${MASCOT_BOUNCE_DURATION} ease-out`,
  'sticker-pop': `sticker-pop ${STICKER_POP_DURATION} ease-out`,
};

// Le rebond du panier après un ajout : la ligne du ticket, ou le compte et le total de la barre, sautent puis se posent.
const cartKeyframes = {
  'cart-bounce': {
    '40%': { translate: '0 -6px' },
    '70%': { translate: '0 0' },
    '85%': { translate: '0 -2px' },
  },
};
const cartAnimations = {
  'cart-bounce': `cart-bounce ${motion.cartBounceDurationMs}ms ease-out`,
};

// La mascotte d'accueil (welcome) salue deux fois du bras, puis reste immobile.
const ARM_WAVE_DURATION = '700ms';
const ARM_WAVE_COUNT = 2;
// Les « z z z » de la mascotte endormie (asleep) montent et s'effacent, sans fin.
const ZZZ_RISE_DURATION = '3s';
// Le point d'interrogation de la mascotte perdue (lost) penche à gauche puis à droite, sans fin.
const QUESTION_MARK_TILT_DURATION = '3s';
const mascotKeyframes = {
  'arm-wave': {
    '0%, 100%': { rotate: '0deg' },
    '30%': { rotate: '-24deg' },
    '70%': { rotate: '10deg' },
  },
  'zzz-rise': {
    '0%': { translate: '0 8px', opacity: '0' },
    '30%': { opacity: '1' },
    '100%': { translate: '-4px -14px', opacity: '0' },
  },
  'question-mark-tilt': {
    '0%, 100%': { rotate: '-12deg' },
    '50%': { rotate: '12deg' },
  },
};
const mascotAnimations = {
  'arm-wave': `arm-wave ${ARM_WAVE_DURATION} ease-in-out ${ARM_WAVE_COUNT}`,
  'zzz-rise': `zzz-rise ${ZZZ_RISE_DURATION} ease-out infinite`,
  'question-mark-tilt': `question-mark-tilt ${QUESTION_MARK_TILT_DURATION} ease-in-out infinite`,
};

// La secousse d'un bloc, de gauche à droite, quand une connexion échoue ou qu'un mot de la ligne de commande est faux.
const SHAKE_DURATION = '400ms';
const shakeKeyframes = {
  shake: {
    '0%, 100%': { translate: '0' },
    '20%': { translate: '-8px' },
    '40%': { translate: '8px' },
    '60%': { translate: '-4px' },
    '80%': { translate: '4px' },
  },
};
const shakeAnimations = {
  shake: `shake ${SHAKE_DURATION} ease-in-out`,
};

// Le chargeur presque vide grossit et revient, sans fin, à un battement par seconde.
const LOW_MAGAZINE_PULSE_DURATION = '1s';
const magazineKeyframes = {
  'magazine-low': {
    '50%': { scale: '1.12' },
  },
};
const magazineAnimations = {
  'magazine-low': `magazine-low ${LOW_MAGAZINE_PULSE_DURATION} ease-in-out infinite`,
};

// Les frites du chargement sautent l'une après l'autre, sans fin : le délai de chacune est dans le composant.
const FRY_JUMP_DURATION = '900ms';
// L'indicateur de chargement du jeu n'apparaît qu'après un délai : il ne clignote pas quand le jeu s'ouvre vite.
const LOADER_APPEAR_DELAY = '400ms';
const LOADER_APPEAR_DURATION = '200ms';
const loaderKeyframes = {
  'loader-appear': {
    from: { opacity: '0' },
  },
  'fry-jump': {
    '0%, 60%, 100%': { translate: '0' },
    '30%': { translate: '0 -12px' },
  },
};
const loaderAnimations = {
  // « both » garde l'indicateur invisible pendant son délai.
  'loader-appear': `loader-appear ${LOADER_APPEAR_DURATION} linear ${LOADER_APPEAR_DELAY} both`,
  'fry-jump': `fry-jump ${FRY_JUMP_DURATION} ease-in-out infinite`,
};

// La pluie de frites d'une commande confirmée : chacune tombe de haut en bas en tournant.
// Sa place, son délai, sa durée et ses angles sont dans le composant.
const rainKeyframes = {
  'fry-fall': {
    from: { transform: 'translateY(0) rotate(var(--fry-tilt))' },
    to: { transform: 'translateY(calc(100vh + 12rem)) rotate(calc(var(--fry-tilt) + var(--fry-spin)))' },
  },
};
const rainAnimations = {
  // La durée est remplacée par celle de la frite. « both » garde la frite au-dessus de l'écran pendant son délai.
  'fry-fall': `fry-fall ${motion.fryRainDurationMs}ms linear both`,
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...colors,
        // Palette crème principale (plus épurée)
        cream: {
          50: '#FFFEF7',
          100: '#FFFBF0',
          200: '#FFF5E6',
          300: '#FFEDCD', // Couleur crème principale existante
          400: '#FFE5B8',
          500: '#FFDDA3',
          600: '#F5D18E',
          700: '#E8C47C',
          800: '#D4B16A',
          900: '#C09E58',
        },
        // Couleurs principales - rouge chaleureux
        primary: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444', // Rouge principal
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        // Couleurs chaudes pour la navigation et accents
        warm: {
          50: '#FDF8F6',
          100: '#F2E8E5',
          200: '#EADDD7',
          300: '#E0D1CC',
          400: '#D69E2E',
          500: '#C05621', // Brun chaleureux pour navbar
          600: '#B45309',
          700: '#9C4221',
          800: '#7C2D12',
          900: '#451A03',
        },
        // Couleurs secondaires (jaune/orange adouci)
        secondary: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24', // Jaune moins agressif
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        // Tons neutres épurés
        neutral: {
          50: '#FAFAFA',
          100: '#F5F5F5',
          200: '#E5E5E5',
          300: '#D4D4D4',
          400: '#A3A3A3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#262626',
          900: '#171717',
        },
        // États simplifiés
        success: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          500: '#22C55E',
          600: '#16A34A',
          700: '#15803D',
        },
        error: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#FBBF24', // Jaune adouci
          600: '#D97706',
          700: '#B45309',
        }
      },
      fontFamily: {
        display: ['"Lilita One"', 'sans-serif'],
        body: ['Rubik', 'sans-serif'],
        till: ['"IBM Plex Mono"', 'monospace'],
      },
      fontSize,
      keyframes: { ...copyKeyframes, ...cartKeyframes, ...mascotKeyframes, ...paymentKeyframes, ...shakeKeyframes, ...loaderKeyframes, ...magazineKeyframes, ...rainKeyframes },
      animation: { ...copyAnimations, ...cartAnimations, ...mascotAnimations, ...paymentAnimations, ...shakeAnimations, ...loaderAnimations, ...magazineAnimations, ...rainAnimations },
      backgroundImage: {
        'awning': awning,
        'awning-trim': awningTrim,
      },
      backgroundSize: {
        'awning-trim': `${STRIPE_PERIOD}px ${TRIM_HEIGHT}px`,
      },
      borderWidth: {
        line: `${LINE_WIDTH}px`,
      },
      boxShadow: {
        'hard': `${HARD_SHADOW_OFFSET}px ${HARD_SHADOW_OFFSET}px 0 ${colors.ink}`,
        'hard-sm': `2px 2px 0 ${colors.ink}`,
        'soft': '0 1px 3px 0 rgba(0, 0, 0, 0.06)',
        'medium': '0 2px 6px 0 rgba(0, 0, 0, 0.08)',
        'strong': '0 4px 12px 0 rgba(0, 0, 0, 0.10)',
        'inner-soft': 'inset 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      },
      dropShadow: {
        receipt: receiptOutlineAndShadow,
      },
      borderRadius: {
        'block': '12px',
        'sticker': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '20px',
        '3xl': '24px',
        '4xl': '32px',
      },
      spacing: {
        ...spacing.steps,
        'edge': 'var(--spacing-edge)',
        'top-bar': TOP_BAR_HEIGHT,
        '18': '4.5rem',
        '88': '22rem',
      }
    },
  },
  plugins: [addPageEdge, addTornEdge],
};
