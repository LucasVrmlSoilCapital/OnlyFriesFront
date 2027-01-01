import { UpgradeKind } from "../../game";
import { createControls, gameKeyOf } from "./controls";
import { SHOT_HEIGHT, toView } from "./projection";

// La caméra en haut à gauche du dessin de la carte : un point de l'écran est ce même point du dessin.
const NO_SCROLL = { x: 0, y: 0 };

describe("game controls", () => {
  test("the up arrow moves toward the top of the screen, the far corner of the map", () => {
    const controls = createControls();

    controls.pressKey("ArrowUp");

    expect(controls.readTickInput(NO_SCROLL).move).toEqual({ x: -1, y: -1 });
  });

  test("the letters z, q, s and d move like the four arrows", () => {
    const moveFor = (gameKey: string) => {
      const controls = createControls();
      controls.pressKey(gameKey);

      return controls.readTickInput(NO_SCROLL).move;
    };

    expect(moveFor("z")).toEqual(moveFor("ArrowUp"));
    expect(moveFor("q")).toEqual({ x: -1, y: 1 });
    expect(moveFor("s")).toEqual({ x: 1, y: 1 });
    expect(moveFor("d")).toEqual({ x: 1, y: -1 });
  });

  test("the letters w and a move too, for a QWERTY keyboard", () => {
    const moveFor = (gameKey: string) => {
      const controls = createControls();
      controls.pressKey(gameKey);

      return controls.readTickInput(NO_SCROLL).move;
    };

    expect(moveFor("w")).toEqual({ x: -1, y: -1 });
    expect(moveFor("a")).toEqual({ x: -1, y: 1 });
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

  test("a letter pressed as a capital and released as a small letter no longer moves", () => {
    const controls = createControls();
    // Les deux événements désignent une touche du jeu : `!` écarte le cas sans touche.
    controls.pressKey(gameKeyOf({ key: "Z", code: "KeyW" })!);

    controls.releaseKey(gameKeyOf({ key: "z", code: "KeyW" })!);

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

  test("the right button, however long it is held, throws one burger", () => {
    const controls = createControls();

    controls.pressThrow();
    const throwAtOnPress = controls.readTickInput(NO_SCROLL).throwAt;
    const throwAtWhileHeld = controls.readTickInput(NO_SCROLL).throwAt;

    expect(throwAtOnPress).not.toBeNull();
    expect(throwAtWhileHeld).toBeNull();
  });

  test("the space bar, repeated by the keyboard while it is held, throws one burger", () => {
    const controls = createControls();

    controls.pressKey("Space");
    const throwAtOnPress = controls.readTickInput(NO_SCROLL).throwAt;
    controls.pressKey("Space");
    const throwAtOnRepeat = controls.readTickInput(NO_SCROLL).throwAt;

    expect(throwAtOnPress).not.toBeNull();
    expect(throwAtOnRepeat).toBeNull();
  });

  test("the space bar released and pressed again throws the next burger", () => {
    const controls = createControls();
    controls.pressKey("Space");
    controls.readTickInput(NO_SCROLL);

    controls.releaseKey("Space");
    controls.pressKey("Space");

    expect(controls.readTickInput(NO_SCROLL).throwAt).not.toBeNull();
  });

  test("the R key, repeated by the keyboard while it is held, asks for one reload", () => {
    const controls = createControls();

    controls.pressKey("r");
    const isReloadAskedOnPress = controls.readTickInput(NO_SCROLL).isReloadKeyPressed;
    controls.pressKey("r");
    const isReloadAskedOnRepeat = controls.readTickInput(NO_SCROLL).isReloadKeyPressed;

    expect([isReloadAskedOnPress, isReloadAskedOnRepeat]).toEqual([true, false]);
  });

  test("the R key asks for a reload while the automatic shooting is on", () => {
    const controls = createControls();
    controls.pressKey("e");

    controls.pressKey("r");

    expect(controls.readTickInput(NO_SCROLL).isReloadKeyPressed).toBe(true);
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
  });

  test("a chosen upgrade is read by one tick only", () => {
    const controls = createControls();

    controls.chooseUpgrade("blast");

    expect(controls.readTickInput(NO_SCROLL).chosenUpgrade).toBe("blast");
    expect(controls.readTickInput(NO_SCROLL).chosenUpgrade).toBeUndefined();
  });

  test("the digit keys 1, 2 and 3 take the cards of the offer in the order shown", () => {
    const offer: UpgradeKind[] = ["bigPot", "sprint", "blast"];
    const chosenWith = (code: string) => {
      const controls = createControls();
      controls.pressKey(code);

      return controls.readTickInput(NO_SCROLL, undefined, offer).chosenUpgrade;
    };

    expect(["Digit1", "Digit2", "Digit3"].map(chosenWith)).toEqual(["bigPot", "sprint", "blast"]);
    expect(["Numpad1", "Numpad2", "Numpad3"].map(chosenWith)).toEqual(["bigPot", "sprint", "blast"]);
  });

  test("a digit key past the last card of the offer chooses nothing", () => {
    const controls = createControls();

    controls.pressKey("Digit3");

    expect(controls.readTickInput(NO_SCROLL, undefined, ["bigPot", "sprint"]).chosenUpgrade).toBeUndefined();
  });

  test("releasing everything stops moving and shooting", () => {
    const controls = createControls();
    controls.pressKey("ArrowUp");
    controls.pressTrigger();
    controls.pressKey("r");

    controls.releaseAll();

    expect(controls.readTickInput(NO_SCROLL)).toEqual({
      move: { x: 0, y: 0 },
      shootAt: null,
      isAutoShot: false,
      throwAt: null,
      isReloadKeyPressed: false,
      isSprintKeyHeld: false,
    });
  });
});

describe("the keys the game reads", () => {
  test("a letter is read as typed, whatever the place of its key", () => {
    expect(gameKeyOf({ key: "z", code: "KeyW" })).toBe("z");
    expect(gameKeyOf({ key: "z", code: "KeyK" })).toBe("z");
    expect(gameKeyOf({ key: "e", code: "KeyD" })).toBe("e");
  });

  test("the letter r, small or capital, is a key of the game", () => {
    expect(gameKeyOf({ key: "r", code: "KeyR" })).toBe("r");
    expect(gameKeyOf({ key: "R", code: "KeyR" })).toBe("r");
  });

  test("a capital is read like its small letter", () => {
    expect(gameKeyOf({ key: "Z", code: "KeyW" })).toBe("z");
    expect(gameKeyOf({ key: "E", code: "KeyE" })).toBe("e");
  });

  test("a key that types another letter is not read for its place", () => {
    expect(gameKeyOf({ key: "k", code: "KeyW" })).toBeUndefined();
  });

  test("arrows, the space bar, Shift and digits are read by the place of their key", () => {
    expect(gameKeyOf({ key: "ArrowUp", code: "ArrowUp" })).toBe("ArrowUp");
    expect(gameKeyOf({ key: " ", code: "Space" })).toBe("Space");
    expect(gameKeyOf({ key: "Shift", code: "ShiftRight" })).toBe("ShiftRight");
    // Sur un clavier français, la touche du 1 tape « & » sans Maj.
    expect(gameKeyOf({ key: "&", code: "Digit1" })).toBe("Digit1");
    expect(gameKeyOf({ key: "End", code: "Numpad1" })).toBe("Numpad1");
  });
});

describe("automatic shooting, for a player without a mouse", () => {
  const autoAim = { shootAt: { x: 900, y: 400 }, throwAt: { x: 1400, y: 400 } };

  const controlsWithAutoShootingOn = () => {
    const controls = createControls();
    controls.pressKey("e");
    controls.releaseKey("e");

    return controls;
  };

  test("the E key turns it on: it shoots at the nearest enemy without a click", () => {
    const controls = controlsWithAutoShootingOn();

    const { shootAt, throwAt } = controls.readTickInput(NO_SCROLL, autoAim);

    expect(controls.isAutoShootingOn()).toBe(true);
    expect(shootAt).toEqual(autoAim.shootAt);
    expect(throwAt).toBeNull();
  });

  test("its shots are marked as automatic, those of a click are not", () => {
    const automatic = controlsWithAutoShootingOn();
    const mouse = createControls();
    mouse.pressTrigger();

    expect(automatic.readTickInput(NO_SCROLL, autoAim).isAutoShot).toBe(true);
    expect(mouse.readTickInput(NO_SCROLL, autoAim).isAutoShot).toBe(false);
  });

  test("the space bar throws the burger at the nearest enemy", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressKey("Space");

    expect(controls.readTickInput(NO_SCROLL, autoAim).throwAt).toEqual(autoAim.throwAt);
  });

  test("with no enemy left, it does not shoot", () => {
    const controls = controlsWithAutoShootingOn();

    expect(controls.readTickInput(NO_SCROLL, { shootAt: null, throwAt: null }).shootAt).toBeNull();
  });

  test("E pressed again turns it off", () => {
    const controls = controlsWithAutoShootingOn();

    controls.pressKey("e");

    expect(controls.isAutoShootingOn()).toBe(false);
    expect(controls.readTickInput(NO_SCROLL, autoAim).shootAt).toBeNull();
  });

  test("E kept down does not switch it back and forth", () => {
    const controls = createControls();

    controls.pressKey("e");
    controls.pressKey("e");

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
