import { createControls } from "./controls";
import { SHOT_HEIGHT, toView } from "./projection";

// La caméra en haut à gauche du dessin de la carte : un point de l'écran est ce même point du dessin.
const NO_SCROLL = { x: 0, y: 0 };

describe("game controls", () => {
  test("the up arrow moves toward the top of the screen, the far corner of the map", () => {
    const controls = createControls();

    controls.pressKey("ArrowUp");

    expect(controls.readTickInput(NO_SCROLL).move).toEqual({ x: -1, y: -1 });
  });

  // Les codes désignent la place de la touche : ce sont Z, Q, S et D sur un clavier français.
  test("Z, Q, S and D move like the four arrows", () => {
    const moveFor = (code: string) => {
      const controls = createControls();
      controls.pressKey(code);

      return controls.readTickInput(NO_SCROLL).move;
    };

    expect(moveFor("KeyW")).toEqual(moveFor("ArrowUp"));
    expect(moveFor("KeyA")).toEqual({ x: -1, y: 1 });
    expect(moveFor("KeyS")).toEqual({ x: 1, y: 1 });
    expect(moveFor("KeyD")).toEqual({ x: 1, y: -1 });
  });

  test("two arrows move between their two directions", () => {
    const controls = createControls();

    controls.pressKey("ArrowUp");
    controls.pressKey("ArrowRight");

    expect(controls.readTickInput(NO_SCROLL).move).toEqual({ x: 0, y: -1 });
  });

  test("a released arrow no longer moves", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");

    controls.releaseKey("ArrowUp");

    expect(controls.readTickInput(NO_SCROLL).move).toEqual({ x: 0, y: 0 });
  });

  test("a held click shoots at the point of the map under the cursor, at the height of the shots", () => {
    const controls = createControls();
    controls.aimAt(toView({ x: 700, y: 300 }, SHOT_HEIGHT));

    controls.pressTrigger();

    controls.readTickInput(NO_SCROLL);
    const { shootAt } = controls.readTickInput(NO_SCROLL);
    expect(shootAt?.x).toBeCloseTo(700);
    expect(shootAt?.y).toBeCloseTo(300);
  });

  test("a click shoots under the cursor wherever the camera is", () => {
    const controls = createControls();
    const cameraOrigin = { x: -300, y: 250 };
    const onMap = toView({ x: 1500, y: 700 }, SHOT_HEIGHT);
    controls.aimAt({ x: onMap.x - cameraOrigin.x, y: onMap.y - cameraOrigin.y });

    controls.pressTrigger();
    controls.pressThrow();

    const { shootAt, throwAt } = controls.readTickInput(cameraOrigin);
    expect(shootAt?.x).toBeCloseTo(1500);
    expect(shootAt?.y).toBeCloseTo(700);
    // Le burger vise le sol : le point du sol sous le curseur, plus près du haut de l'écran que le tir.
    expect(throwAt?.x).toBeCloseTo(1448.48);
    expect(throwAt?.y).toBeCloseTo(648.48);
  });

  test("a click shorter than a tick still shoots once", () => {
    const controls = createControls();

    controls.pressTrigger();
    controls.releaseTrigger();

    expect(controls.readTickInput(NO_SCROLL).shootAt).not.toBeNull();
    expect(controls.readTickInput(NO_SCROLL).shootAt).toBeNull();
  });

  test("the space bar throws a burger at the floor under the cursor", () => {
    const controls = createControls();
    controls.aimAt(toView({ x: 200, y: 800 }));

    controls.pressKey("Space");

    const { throwAt } = controls.readTickInput(NO_SCROLL);
    expect(throwAt?.x).toBeCloseTo(200);
    expect(throwAt?.y).toBeCloseTo(800);
  });

  test("releasing everything stops moving and shooting", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");
    controls.pressTrigger();

    controls.releaseAll();

    expect(controls.readTickInput(NO_SCROLL)).toEqual({ move: { x: 0, y: 0 }, shootAt: null, throwAt: null });
  });
});
