// Colors, spacings and text sizes are in separate files: the /design page reads them too.
// So is the duration of the "Copied!" sticker: the top bar removes the sticker when its fade ends.
const colors = require('./src/config/colors.json');
const spacing = require('./src/config/spacing.json');
const textSizes = require('./src/config/textSizes.json');
const motion = require('./src/config/motion.json');

const fontSize = Object.fromEntries(
  Object.entries(textSizes).map(([name, { size, lineHeight }]) => [name, [size, { lineHeight }]])
);

// The height of the top bar on a session page, measured on screen: the fixed cart starts just below it.
const TOP_BAR_HEIGHT = '98px';

// The margin at the edge of the page is smaller on a phone: a CSS variable changes it everywhere.
const addPageEdge = ({ addBase, theme }) => {
  addBase({
    ':root': { '--spacing-edge': spacing.edgeOnPhone },
    [`@media (min-width: ${theme('screens.sm')})`]: {
      ':root': { '--spacing-edge': spacing.steps.edge },
    },
  });
};

// The stripes of the awning, then its scalloped edge: one half circle per stripe, outlined in the ink color.
const STRIPE_WIDTH = 44;
const STRIPE_PERIOD = 2 * STRIPE_WIDTH;
const SCALLOP_RADIUS = STRIPE_WIDTH / 2;
const SCALLOP_OUTLINE_WIDTH = 3;
// The height of the edge: that of the half circle, plus a little air below it.
const TRIM_HEIGHT = 24;
// Half a pixel between two colors of a gradient avoids a jagged edge.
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

// The outline of the receipt follows its torn edge: the mask would cut a border,
// so four offset shadows draw it, and the fifth makes the hard shadow.
const receiptOutlineAndShadow = [
  `${LINE_WIDTH}px 0 0 ${colors.ink}`,
  `-${LINE_WIDTH}px 0 0 ${colors.ink}`,
  `0 ${LINE_WIDTH}px 0 ${colors.ink}`,
  `0 -${LINE_WIDTH}px 0 ${colors.ink}`,
  `${HARD_SHADOW_OFFSET}px ${HARD_SHADOW_OFFSET}px 0 ${colors.ink}`,
];

// The torn edge: teeth cut out at the bottom by a mask.
const TOOTH_WIDTH = 16;
// The last pixel of the box stays unpainted and the teeth end above it: otherwise, when the bottom of the receipt
// falls between two pixels, Chromium leaves under the teeth a row that the outline redraws as lines.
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

// The confirmation of a copy: the block sinks, the sticker pops up a bit too big then settles, and fades before leaving.
// The animations move with translate and scale, which leave the sticker its tilt (transform).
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

// The confirmation of a payment: the mascot grows a bit too much then settles, and the "Paid" sticker pops up then stays.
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

// The bounce of the cart after an add: the receipt line, or the count and total of the bar, jump then settle.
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

// The welcome mascot (welcome) waves its arm twice, then stays still.
const ARM_WAVE_DURATION = '700ms';
const ARM_WAVE_COUNT = 2;
// The "z z z" of the sleeping mascot (asleep) rise and fade, endlessly.
const ZZZ_RISE_DURATION = '3s';
// The question mark of the lost mascot (lost) tilts left then right, endlessly.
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

// The shake of a block, left to right, when a sign-in fails or a command line word is wrong.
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

// The nearly empty magazine grows and shrinks back, endlessly, at one beat per second.
const LOW_MAGAZINE_PULSE_DURATION = '1s';
const magazineKeyframes = {
  'magazine-low': {
    '50%': { scale: '1.12' },
  },
};
const magazineAnimations = {
  'magazine-low': `magazine-low ${LOW_MAGAZINE_PULSE_DURATION} ease-in-out infinite`,
};

// The loading fries jump one after the other, endlessly: the delay of each is in the component.
const FRY_JUMP_DURATION = '900ms';
const loaderKeyframes = {
  'fry-jump': {
    '0%, 60%, 100%': { translate: '0' },
    '30%': { translate: '0 -12px' },
  },
};
const loaderAnimations = {
  'fry-jump': `fry-jump ${FRY_JUMP_DURATION} ease-in-out infinite`,
};

// The fry rain of a confirmed order: each fry falls from top to bottom while turning.
// Its place, delay, duration and angles are in the component.
const rainKeyframes = {
  'fry-fall': {
    from: { transform: 'translateY(0) rotate(var(--fry-tilt))' },
    to: { transform: 'translateY(calc(100vh + 12rem)) rotate(calc(var(--fry-tilt) + var(--fry-spin)))' },
  },
};
const rainAnimations = {
  // The duration is replaced by that of the fry. "both" keeps the fry above the screen during its delay.
  'fry-fall': `fry-fall ${motion.fryRainDurationMs}ms linear both`,
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...colors,
        cream: {
          50: '#FFFEF7',
          100: '#FFFBF0',
          200: '#FFF5E6',
          300: '#FFEDCD', // Main cream color
          400: '#FFE5B8',
          500: '#FFDDA3',
          600: '#F5D18E',
          700: '#E8C47C',
          800: '#D4B16A',
          900: '#C09E58',
        },
        primary: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        // Colors for the navigation bar and accents
        warm: {
          50: '#FDF8F6',
          100: '#F2E8E5',
          200: '#EADDD7',
          300: '#E0D1CC',
          400: '#D69E2E',
          500: '#C05621',
          600: '#B45309',
          700: '#9C4221',
          800: '#7C2D12',
          900: '#451A03',
        },
        secondary: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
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
          500: '#FBBF24',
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
