import { createEnemy } from "../../../game/enemies";
import { gameWithPlayerAt } from "../../../game/testGames";
import { createScene, Scene } from "../scene";
import { drawScene } from "./drawScene";
import { installFakeCanvas } from "./fakeCanvas";
import { prepareGameArt } from "./gameArt";

const center = { x: 500, y: 500 };
const sceneWithVegetables: Scene = {
  ...createScene(1),
  game: {
    ...gameWithPlayerAt(center),
    tick: 1,
    enemies: [createEnemy({ id: 1, kind: "broccoli", position: { x: 700, y: 500 } }), createEnemy({ id: 4, kind: "carrot", position: { x: 500, y: 700 } })],
  },
  enemyLooks: { 1: { facing: 1, isWalking: true, hurtTicks: 0 }, 4: { facing: -1, isWalking: true, hurtTicks: 0 } },
};

let canvases: ReturnType<typeof installFakeCanvas>;
beforeEach(() => {
  canvases = installFakeCanvas();
});

// Prépare les dessins, puis rend de quoi dessiner une image et voir si elle en trace de nouveaux.
const prepareThenWatchNewCanvases = async () => {
  const { backdrop, spriteCache } = await prepareGameArt(document.createElement("canvas"), new AbortController().signal);
  const { ctx } = canvases.contextOf(document.createElement("canvas"));
  // Un espion posé par un test précédent garde ses appels : la préparation ne doit pas compter.
  const createElement = vi.spyOn(document, "createElement").mockClear();

  return { backdrop, spriteCache, ctx, createElement };
};

describe("what is drawn ahead of a game", () => {
  test("the decor and the walking vegetables of the first images are not drawn again", async () => {
    const { backdrop, spriteCache, ctx, createElement } = await prepareThenWatchNewCanvases();

    drawScene(ctx, sceneWithVegetables, { backdrop, spriteCache, cursor: center, showsCrosshair: false });

    expect(createElement).not.toHaveBeenCalled();
  });

  // Sur un écran dense, tous les dessins ensemble dépassent la mémoire des dessins gardés.
  test("on a dense screen, the vegetables of the first waves are still not drawn again", async () => {
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
    const { backdrop, spriteCache, ctx, createElement } = await prepareThenWatchNewCanvases();

    drawScene(ctx, sceneWithVegetables, { backdrop, spriteCache, cursor: center, showsCrosshair: false });

    expect(createElement).not.toHaveBeenCalled();
  });

  test("on a dense screen, a vegetable of the late waves has a drawing ready too", async () => {
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
    const { backdrop, spriteCache, ctx, createElement } = await prepareThenWatchNewCanvases();
    // Ce numéro place le champignon sur la première pose de sa marche.
    const mushroom = createEnemy({ id: 60, kind: "mushroom", position: { x: 700, y: 500 } });
    const game = { ...gameWithPlayerAt(center), tick: 1, enemies: [mushroom] };
    const sceneWithMushroom: Scene = { ...createScene(1), game, enemyLooks: { 60: { facing: 1, isWalking: true, hurtTicks: 0 } } };

    drawScene(ctx, sceneWithMushroom, { backdrop, spriteCache, cursor: center, showsCrosshair: false });

    expect(createElement).not.toHaveBeenCalled();
  });

  test("the drawing stops when the window closes", async () => {
    const abort = new AbortController();
    const screen = document.createElement("canvas");
    const createElement = vi.spyOn(document, "createElement");

    const preparation = prepareGameArt(screen, abort.signal);
    abort.abort();
    await preparation;

    // Le décor vide et rien d'autre que lui : une préparation entière crée des centaines de canvas.
    expect(createElement.mock.calls.length).toBeLessThan(5);
  });
});
