import { createControls, GAME_KEYS } from "./controls";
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

  test("either Shift key sprints while it is held", () => {
    const controls = createControls();

    controls.pressKey("ShiftLeft");
    const withLeft = controls.readTickInput(NO_SCROLL).isSprintKeyHeld;
    controls.releaseKey("ShiftLeft");
    const released = controls.readTickInput(NO_SCROLL).isSprintKeyHeld;
    controls.pressKey("ShiftRight");
    const withRight = controls.readTickInput(NO_SCROLL).isSprintKeyHeld;

    expect([withLeft, released, withRight]).toEqual([true, false, true]);
    expect(GAME_KEYS).toEqual(expect.arrayContaining(["ShiftLeft", "ShiftRight"]));
  });

  test("a chosen upgrade is read by one tick only", () => {
    const controls = createControls();

    controls.chooseUpgrade("blast");

    expect(controls.readTickInput(NO_SCROLL).chosenUpgrade).toBe("blast");
    expect(controls.readTickInput(NO_SCROLL).chosenUpgrade).toBeUndefined();
  });

  test("the digit keys 1, 2 and 3 choose the double shot, the burger and the sprint", () => {
    const chosenWith = (code: string) => {
      const controls = createControls();
      controls.pressKey(code);

      return controls.readTickInput(NO_SCROLL).chosenUpgrade;
    };

    expect(["Digit1", "Digit2", "Digit3"].map(chosenWith)).toEqual(["multiShot", "blast", "sprint"]);
    expect(["Numpad1", "Numpad2", "Numpad3"].map(chosenWith)).toEqual(["multiShot", "blast", "sprint"]);
    expect(GAME_KEYS).toEqual(expect.arrayContaining(["Digit1", "Digit2", "Digit3"]));
  });

  test("releasing everything stops moving and shooting", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");
    controls.pressTrigger();

    controls.releaseAll();

    expect(controls.readTickInput(NO_SCROLL)).toEqual({ move: { x: 0, y: 0 }, shootAt: null, isAutoShot: false, throwAt: null, isSprintKeyHeld: false });
  });
});

describe("automatic shooting, for a player without a mouse", () => {
  const nearestEnemy = { x: 900, y: 400 };

  const controlsWithAutoShootingOn = () => {
    const controls = createControls();
    controls.pressKey("KeyE");
    controls.releaseKey("KeyE");

    return controls;
  };

  test("the E key turns it on: it shoots at the nearest enemy without a click", () => {
    const controls = controlsWithAutoShootingOn();

    const { shootAt, throwAt } = controls.readTickInput(NO_SCROLL, nearestEnemy);

    expect(controls.isAutoShootingOn()).toBe(true);
    expect(shootAt).toEqual(nearestEnemy);
    expect(throwAt).toBeNull();
  });

  test("its shots are marked as automatic, those of a click are not", () => {
    const automatic = controlsWithAutoShootingOn();
    const mouse = createControls();
    mouse.pressTrigger();

    expect(automatic.readTickInput(NO_SCROLL, nearestEnemy).isAutoShot).toBe(true);
    expect(mouse.readTickInput(NO_SCROLL, nearestEnemy).isAutoShot).toBe(false);
  });

  test("the space bar throws the burger at the nearest enemy", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressKey("Space");

    expect(controls.readTickInput(NO_SCROLL, nearestEnemy).throwAt).toEqual(nearestEnemy);
  });

  test("with no enemy left, it does not shoot", () => {
    const controls = controlsWithAutoShootingOn();

    expect(controls.readTickInput(NO_SCROLL, null).shootAt).toBeNull();
  });

  test("E pressed again turns it off", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressKey("KeyE");

    expect(controls.isAutoShootingOn()).toBe(false);
    expect(controls.readTickInput(NO_SCROLL, nearestEnemy).shootAt).toBeNull();
  });

  test("E kept down does not switch it back and forth", () => {
    const controls = createControls();

    controls.pressKey("KeyE");
    controls.pressKey("KeyE");

    expect(controls.isAutoShootingOn()).toBe(true);
  });

  test("a left click turns it off", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressTrigger();

    expect(controls.isAutoShootingOn()).toBe(false);
  });

  test("a right click turns it off", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressThrow();

    expect(controls.isAutoShootingOn()).toBe(false);
  });

  test("it stays on when the game pauses", () => {
    const controls = controlsWithAutoShootingOn();

    controls.releaseAll();

    expect(controls.isAutoShootingOn()).toBe(true);
  });
});
