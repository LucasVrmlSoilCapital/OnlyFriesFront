const { theme } = require("../../tailwind.config");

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
});

export {};
