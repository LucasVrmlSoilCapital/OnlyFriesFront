/**
 * @vitest-environment node
 */
const postcss = require("postcss");
const tailwindcss = require("tailwindcss");
const config = require("../../tailwind.config");

const { theme } = config;

const compileCssFor = async (classNames: string) => {
  const compiler = postcss([tailwindcss({ ...config, content: [{ raw: classNames }] })]);
  const { css } = await compiler.process("@tailwind base; @tailwind utilities;", { from: undefined });

  return css;
};

describe("Tailwind design tokens", () => {
  test("each color of the design is available under the name of its role", () => {
    expect(theme.extend.colors).toMatchObject({
      page: "#FFC72C",
      ink: "#34190A",
      block: "#FFF3D1",
      paper: "#FFFBEF",
      action: "#D42E17",
      alert: "#D42E17",
      ok: "#26793F",
      disabled: "#E3D5B0",
      "disabled-ink": "#6B5B47",
      fry: "#FFB627",
    });
  });

  test("the three fonts are available as display, body and till", () => {
    expect(theme.extend.fontFamily).toEqual({
      display: ['"Lilita One"', "sans-serif"],
      body: ["Rubik", "sans-serif"],
      till: ['"IBM Plex Mono"', "monospace"],
    });
  });

  test("the outline, the two ink shadows and the two radii are available under their names", () => {
    expect(theme.extend.borderWidth).toEqual({ line: "2.5px" });
    expect(theme.extend.boxShadow).toMatchObject({
      hard: "3px 3px 0 #34190A",
      "hard-sm": "2px 2px 0 #34190A",
    });
    expect(theme.extend.borderRadius).toMatchObject({ block: "12px", sticker: "8px" });
  });

  test("the awning stripes and the awning trim are drawn in the action and block colors", () => {
    expect(theme.extend.backgroundImage.awning).toContain("#D42E17 0 44px, #FFF3D1 44px 88px");
    expect(theme.extend.backgroundImage["awning-trim"]).toContain("#D42E17 19px, #34190A 19.5px 22px");
    expect(theme.extend.backgroundImage["awning-trim"]).toContain("#FFF3D1 19px, #34190A 19.5px 22px");
    expect(theme.extend.backgroundSize).toEqual({ "awning-trim": "88px 24px" });
  });

  test("the receipt has the ink outline around its shape, then the hard shadow", () => {
    expect(theme.extend.dropShadow).toEqual({
      receipt: [
        "2.5px 0 0 #34190A",
        "-2.5px 0 0 #34190A",
        "0 2.5px 0 #34190A",
        "0 -2.5px 0 #34190A",
        "3px 3px 0 #34190A",
      ],
    });
  });

  test("a torn bottom edge is available, cut in teeth 16px wide", async () => {
    const css = await compileCssFor("torn-bottom");

    expect(css).toMatch(/\.torn-bottom\s*{[^}]*-webkit-mask: conic-gradient\(from -45deg at bottom[^;]*50% top \/ 16px calc\(100% - 1px\) repeat-x/);
    expect(css).toMatch(/[^-]mask: conic-gradient\(from -45deg at bottom[^;]*50% top \/ 16px calc\(100% - 1px\) repeat-x/);
  });

  // La dernière rangée d'un ticket dont le bas tombe entre deux pixels échappe au masque sous Chromium,
  // et le contour la redessine en lignes.
  test("a torn paper is not painted on the last pixel of its box, below the teeth", async () => {
    const css = await compileCssFor("torn-bottom");

    expect(css).toMatch(/\.torn-bottom\s*{\s*border-bottom: 1px solid transparent;\s*background-clip: padding-box;/);
  });

  test("the spacing steps are available under their names", () => {
    expect(theme.extend.spacing).toMatchObject({
      tight: "8px",
      inside: "12px",
      between: "16px",
      section: "40px",
    });
  });

  test("the height of the top bar is available as a spacing under the name top-bar", () => {
    expect(theme.extend.spacing).toMatchObject({ "top-bar": "98px" });
  });

  test("the page edge is 16px under 640px wide and 24px from there", async () => {
    const css = await compileCssFor("px-edge");

    expect(css).toMatch(/\.px-edge\s*{\s*padding-left: var\(--spacing-edge\)/);
    expect(css).toMatch(/:root\s*{\s*--spacing-edge: 16px/);
    expect(css).toMatch(/@media \(min-width: 640px\)\s*{\s*:root\s*{\s*--spacing-edge: 24px/);
  });

  test("the block press moves the block onto its shadow, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-block-press");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes block-press\s*{\s*40%\s*{\s*translate: 3px 3px;\s*box-shadow: 0 0 0 #34190A/);
    expect(css).toMatch(/animation: block-press 250ms ease-out/);
  });

  test("the copied sticker pops in larger than its final size, then settles", async () => {
    const css = await compileCssFor("motion-safe:animate-sticker-pop-and-fade");

    expect(css).toMatch(/@keyframes sticker-pop\s*{\s*0%\s*{\s*scale: 0.3;?\s*}\s*70%\s*{\s*scale: 1.15;?\s*}\s*100%\s*{\s*scale: 1/);
    expect(css).toMatch(/animation: sticker-pop 300ms ease-out, sticker-fade 1500ms forwards/);
  });

  test("the copied sticker fades out at the end of the 1.5 seconds it stays", async () => {
    const css = await compileCssFor("animate-sticker-fade");

    expect(css).toMatch(/@keyframes sticker-fade\s*{\s*0%, 80%\s*{\s*opacity: 1;?\s*}\s*100%\s*{\s*opacity: 0/);
    expect(css).toMatch(/animation: sticker-fade 1500ms forwards/);
  });

  test("the cart bounce jumps up and lands within 400ms, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-cart-bounce");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes cart-bounce\s*{\s*40%\s*{\s*translate: 0 -6px;?\s*}\s*70%\s*{\s*translate: 0 0;?\s*}\s*85%\s*{\s*translate: 0 -2px/);
    expect(css).toMatch(/animation: cart-bounce 400ms ease-out/);
  });

  test("the welcome mascot waves its arm twice, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-arm-wave");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes arm-wave\s*{\s*0%, 100%\s*{\s*rotate: 0deg;?\s*}\s*30%\s*{\s*rotate: -24deg;?\s*}\s*70%\s*{\s*rotate: 10deg/);
    expect(css).toMatch(/animation: arm-wave 700ms ease-in-out 2;/);
  });

  test("the z z z of the asleep mascot rise and fade in a loop of 3 seconds, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-zzz-rise");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes zzz-rise\s*{\s*0%\s*{\s*translate: 0 8px;\s*opacity: 0;?\s*}\s*30%\s*{\s*opacity: 1;?\s*}\s*100%\s*{\s*translate: -4px -14px;\s*opacity: 0/);
    expect(css).toMatch(/animation: zzz-rise 3s ease-out infinite/);
  });

  test("the question mark of the lost mascot tilts left and right in a loop of 3 seconds, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-question-mark-tilt");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes question-mark-tilt\s*{\s*0%, 100%\s*{\s*rotate: -12deg;?\s*}\s*50%\s*{\s*rotate: 12deg/);
    expect(css).toMatch(/animation: question-mark-tilt 3s ease-in-out infinite;/);
  });

  test("the mascot bounce grows the mascot then settles it, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-mascot-bounce");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes mascot-bounce\s*{\s*0%\s*{\s*scale: 0.85;?\s*}\s*60%\s*{\s*scale: 1.1;?\s*}\s*100%\s*{\s*scale: 1/);
    expect(css).toMatch(/animation: mascot-bounce 400ms ease-out/);
  });

  test("the sticker can pop without fading out, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-sticker-pop");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes sticker-pop\s*{/);
    expect(css).toMatch(/animation: sticker-pop 300ms ease-out;/);
  });

  test("the shake moves the block left and right then back in place, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-shake");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes shake\s*{\s*0%, 100%\s*{\s*translate: 0;?\s*}\s*20%\s*{\s*translate: -8px;?\s*}\s*40%\s*{\s*translate: 8px;?\s*}\s*60%\s*{\s*translate: -4px;?\s*}\s*80%\s*{\s*translate: 4px/);
    expect(css).toMatch(/animation: shake 400ms ease-in-out;/);
  });

  test("a fry jumps and lands in a loop, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-fry-jump");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes fry-jump\s*{\s*0%, 60%, 100%\s*{\s*translate: 0;?\s*}\s*30%\s*{\s*translate: 0 -12px/);
    expect(css).toMatch(/animation: fry-jump 900ms ease-in-out infinite;/);
  });

  test("the jump animation does not reset the delay of a fry", async () => {
    const css = await compileCssFor("motion-safe:[animation-delay:150ms] motion-safe:animate-fry-jump");

    expect(css).toMatch(/animation: fry-jump[\s\S]*animation-delay: 150ms/);
  });

  test("the game's loader stays unseen for 400 ms, then fades in", async () => {
    const css = await compileCssFor("animate-loader-appear");

    expect(css).toMatch(/@keyframes loader-appear\s*{\s*(from|0%)\s*{\s*opacity: 0/);
    expect(css).toMatch(/animation: loader-appear 200ms linear 400ms both;/);
  });

  test("a fry of the rain falls from the top to under the screen while turning, only when motion is not reduced", async () => {
    const css = await compileCssFor("motion-safe:animate-fry-fall");

    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(css).toMatch(/@keyframes fry-fall\s*{\s*(from|0%)\s*{\s*transform: translateY\(0\) rotate\(var\(--fry-tilt\)\)/);
    expect(css).toMatch(/(to|100%)\s*{\s*transform: translateY\(calc\(100vh \+ 12rem\)\) rotate\(calc\(var\(--fry-tilt\) \+ var\(--fry-spin\)\)\)/);
    expect(css).toMatch(/animation: fry-fall 3000ms linear both;/);
  });

  test("each text size is available with its line height", () => {
    expect(theme.extend.fontSize).toEqual({
      figure: ["64px", { lineHeight: "1" }],
      title: ["32px", { lineHeight: "1.1" }],
      heading: ["24px", { lineHeight: "1.1" }],
      body: ["16px", { lineHeight: "1.5" }],
      note: ["13px", { lineHeight: "1.4" }],
    });
  });
});

export {};
