import { installFakeCanvas } from "./fakeCanvas";
import { Ctx } from "./pen";
import { createSpriteCache, SpriteCache } from "./spriteCache";

// Une image de 100 x 100 pixels.
const box = { left: -50, right: 50, top: -90, bottom: 10 };
const origin = { x: 0, y: 0, isMirrored: false };

let screen: Ctx;
let painted: string[];
let shown: HTMLCanvasElement[];
beforeEach(() => {
  const canvases = installFakeCanvas();
  screen = canvases.contextOf(document.createElement("canvas")).ctx;
  painted = [];
  shown = [];
  screen.drawImage = (source: HTMLCanvasElement) => void shown.push(source);
});

const show = (cache: SpriteCache, key: string) =>
  cache.draw(screen, { key, box, paint: () => painted.push(key) }, origin);

describe("the pictures kept between frames", () => {
  test("a picture shown twice is painted once", () => {
    const cache = createSpriteCache(1);

    show(cache, "carrot");
    show(cache, "carrot");

    expect(painted).toEqual(["carrot"]);
    expect(shown).toHaveLength(2);
  });

  test("a picture has the pixels of the screen, to stay sharp", () => {
    const cache = createSpriteCache(2);

    show(cache, "carrot");

    expect([shown[0].width, shown[0].height]).toEqual([200, 200]);
  });

  test("a picture the browser dropped is painted again", () => {
    const cache = createSpriteCache(1);
    show(cache, "carrot");

    shown[0].dispatchEvent(new Event("contextrestored"));
    show(cache, "carrot");

    expect(painted).toEqual(["carrot", "carrot"]);
  });

  test("past the memory allowed, the picture unused for the longest goes first", () => {
    // La place de deux images.
    const cache = createSpriteCache(1, 20_000);
    show(cache, "carrot");
    show(cache, "corn");
    show(cache, "carrot");

    show(cache, "onion");
    show(cache, "carrot");
    show(cache, "corn");

    expect(painted).toEqual(["carrot", "corn", "onion", "corn"]);
  });

  test("a picture can be shown larger than it was painted", () => {
    const cache = createSpriteCache(1);
    const scales: number[] = [];
    screen.drawImage = () => void scales.push(screen.getTransform().a);

    cache.draw(screen, { key: "puddle", box, paint: () => {} }, { ...origin, stretch: 1.5 });

    expect(scales).toEqual([1.5]);
  });
});
