import { gameWithPlayerAt } from "../../../game/testGames";
import { createScene, Scene } from "../scene";
import { createBackdrop, drawScene } from "./drawScene";
import { installFakeCanvas } from "./fakeCanvas";

const center = { x: 500, y: 500 };
const flyingShot = { id: 1, position: { x: 800, y: 500 }, velocity: { x: 12, y: 0 } };

const sceneWithAShot: Scene = { ...createScene(1), game: { ...gameWithPlayerAt(center), shots: [flyingShot] } };
const sceneWithoutShot: Scene = { ...createScene(1), game: gameWithPlayerAt(center) };

let canvases: ReturnType<typeof installFakeCanvas>;
beforeEach(() => {
  canvases = installFakeCanvas();
});

// Ce que montre un canvas après avoir dessiné ces scènes l'une après l'autre, avec un décor qui a perdu son dessin.
const pictureAfter = (...scenes: Scene[]) => {
  const canvas = document.createElement("canvas");
  const lostBackdrop = document.createElement("canvas");

  const { ctx } = canvases.contextOf(canvas);
  scenes.forEach((scene) => drawScene(ctx, scene, { backdrop: lostBackdrop, cursor: center, showsCrosshair: false }));

  return canvases.contextOf(canvas).picture();
};

describe("a frame drawn when the backdrop has lost its picture", () => {
  test("keeps nothing of the frame before", () => {
    const picture = pictureAfter(sceneWithAShot, sceneWithoutShot);

    expect(picture).toEqual(pictureAfter(sceneWithoutShot));
  });

  test("keeps nothing of the frame before along the edges a shake uncovers", () => {
    const shakingScene: Scene = { ...sceneWithoutShot, effects: [{ type: "shake", age: 0 }] };

    const picture = pictureAfter(sceneWithAShot, shakingScene);

    expect(picture).toEqual(pictureAfter(shakingScene));
  });
});

test("a backdrop whose picture the browser dropped is drawn again once restored", () => {
  const backdrop = createBackdrop(2);
  const context = canvases.contextOf(backdrop);
  const pictureBeforeLoss = context.picture();

  context.losePicture();
  backdrop.dispatchEvent(new Event("contextrestored"));

  expect(context.picture()).toEqual(pictureBeforeLoss);
});
