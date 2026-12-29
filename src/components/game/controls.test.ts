import { createControls } from "./controls";
import { SHOT_HEIGHT, toScene } from "./projection";

describe("game controls", () => {
  test("the up arrow moves toward the top of the screen, the far corner of the map", () => {
    const controls = createControls();

    controls.pressKey("ArrowUp");

    expect(controls.readTickInput().move).toEqual({ x: -1, y: -1 });
  });

  // Les codes désignent la place de la touche : ce sont Z, Q, S et D sur un clavier français.
  test("Z, Q, S and D move like the four arrows", () => {
    const moveFor = (code: string) => {
      const controls = createControls();
      controls.pressKey(code);

      return controls.readTickInput().move;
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

    expect(controls.readTickInput().move).toEqual({ x: 0, y: -1 });
  });

  test("a released arrow no longer moves", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");

    controls.releaseKey("ArrowUp");

    expect(controls.readTickInput().move).toEqual({ x: 0, y: 0 });
  });

  test("a held click shoots at the point of the map under the cursor, at the height of the shots", () => {
    const controls = createControls();
    controls.aimAt(toScene({ x: 700, y: 300 }, SHOT_HEIGHT));

    controls.pressTrigger();

    controls.readTickInput();
    const { shootAt } = controls.readTickInput();
    expect(shootAt?.x).toBeCloseTo(700);
    expect(shootAt?.y).toBeCloseTo(300);
  });

  test("a click shorter than a tick still shoots once", () => {
    const controls = createControls();

    controls.pressTrigger();
    controls.releaseTrigger();

    expect(controls.readTickInput().shootAt).not.toBeNull();
    expect(controls.readTickInput().shootAt).toBeNull();
  });

  test("the space bar throws a burger at the floor under the cursor", () => {
    const controls = createControls();
    controls.aimAt(toScene({ x: 200, y: 800 }));

    controls.pressKey("Space");

    const { throwAt } = controls.readTickInput();
    expect(throwAt?.x).toBeCloseTo(200);
    expect(throwAt?.y).toBeCloseTo(800);
  });

  test("releasing everything stops moving and shooting", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");
    controls.pressTrigger();

    controls.releaseAll();

    expect(controls.readTickInput()).toEqual({ move: { x: 0, y: 0 }, shootAt: null, throwAt: null });
  });
});
