import { createEnemy } from "../../game/enemies";
import { CORN_GUN, DROPS, ENEMIES, GameState, Jump, KETCHUP, sightCenter, TickInput, UPGRADES } from "../../game";
import { addDrop, addEnemy, gameWithPlayerAt, gameWithUpgrades, gameWithWeapon, IDLE } from "../../game/testGames";
import { cameraOrigin } from "./camera";
import { createControls } from "./controls";
import { SHOT_HEIGHT, toView } from "./projection";
import { advanceScene, advanceSceneWithControls, autoAimOf, createScene, enemyFace, mascotFace, Scene } from "./scene";
import { isTrainWhistling } from "./train";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };
const OUTWARD_TICKS = Math.ceil(UPGRADES.fricadelle.reach / UPGRADES.fricadelle.speed);

const sceneOf = (game: GameState): Scene => ({ ...createScene(1), game });

const play = (start: Scene, ticks: number, input: TickInput = IDLE) => {
  let scene = start;
  for (let tick = 0; tick < ticks; tick++) {
    scene = advanceScene(scene, input);
  }

  return scene;
};

const facesOverTime = (start: Scene, ticks: number) => {
  let scene = start;
  const faces = new Set<string>();
  for (let tick = 0; tick < ticks; tick++) {
    scene = advanceScene(scene, IDLE);
    faces.add(mascotFace(scene));
  }

  return faces;
};

describe("the mascot's face", () => {
  test("an idle mascot blinks and looks around", () => {
    // Un ennemi trop loin pour arriver à temps, qui retient la vague suivante.
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 1900, y: 1900 });

    const faces = facesOverTime(sceneOf(game), 600);

    expect(faces).toEqual(new Set(["idle", "blink", "glance"]));
  });

  test("a mascot that shoots makes an effort", () => {
    const scene = play(sceneOf(gameWithPlayerAt(center)), 1, { ...IDLE, shootAt: east });

    expect(mascotFace(scene)).toBe("shooting");
  });

  test("a mascot that is hit winces", () => {
    const scene = play(sceneOf(addEnemy(gameWithPlayerAt(center), "carrot", { x: 510, y: 500 })), 1);

    expect(mascotFace(scene)).toBe("hurt");
  });

  test("a mascot that picks up a drop is happy", () => {
    const scene = play(sceneOf(addDrop(gameWithPlayerAt(center), "fries", center)), 1);

    expect(mascotFace(scene)).toBe("happy");
  });

  test("the mascot has its own face at the end of the game", () => {
    const start = addEnemy(gameWithPlayerAt(center), "carrot", { x: 510, y: 500 });

    const scene = play(sceneOf({ ...start, player: { ...start.player, vitamins: 99 } }), 120);

    expect(mascotFace(scene)).toBe("over");
  });
});

describe("the faces under a sauce", () => {
  test("a mascot on samurai sauce is fired up", () => {
    const game = { ...gameWithPlayerAt(center), boostTicks: { mayo: 0, samurai: 100 } };

    const scene = play(sceneOf(game), 1);

    expect(mascotFace(scene)).toBe("fiery");
  });

  test("an enemy that wades in mayonnaise looks stuck", () => {
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 900, y: 500 });

    const scene = play(sceneOf({ ...game, boostTicks: { mayo: 100, samurai: 0 } }), 1);

    expect(enemyFace(scene, scene.game.enemies[0])).toBe("stuck");
  });
});

describe("the enemies' faces", () => {
  test("an enemy that is hit looks hurt", () => {
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 600, y: 500 });

    const scene = play(sceneOf(game), 8, { ...IDLE, shootAt: { x: 600, y: 500 } });

    expect(enemyFace(scene, scene.game.enemies[0])).toBe("hurt");
  });

  test("the enemies jeer at a beaten mascot", () => {
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 600, y: 500 });

    const scene = play(sceneOf({ ...game, isOver: true }), 1);

    expect(enemyFace(scene, scene.game.enemies[0])).toBe("grimace");
  });

  test("a corn about to shoot puffs up", () => {
    const corn = { ...createEnemy({ id: 1, kind: "corn", position: east }), gunCooldownTicks: 20 };

    expect(enemyFace(sceneOf(gameWithPlayerAt(center)), corn)).toBe("charging");
  });

  test("a corn too far to shoot does not puff up while it walks closer", () => {
    const farAway = { x: center.x + CORN_GUN.range + 50, y: center.y };
    const corn = { ...createEnemy({ id: 1, kind: "corn", position: farAway }), gunCooldownTicks: 0 };

    expect(enemyFace(sceneOf(gameWithPlayerAt(center)), corn)).not.toBe("charging");
  });

  test("a tomato about to burst puffs up", () => {
    const tomato = { ...createEnemy({ id: 1, kind: "tomato", position: east }), health: 1 };

    expect(enemyFace(sceneOf(gameWithPlayerAt(center)), tomato)).toBe("charging");
  });
});

describe("the chili's dash on screen", () => {
  const chiliInPhase = (phase: "windup" | "dashing") => ({
    ...createEnemy({ id: 1, kind: "chili", position: east }),
    dash: { phase, ticksLeft: 10, direction: { x: -1, y: 0 } },
  });

  test("a chili winding up puffs up", () => {
    expect(enemyFace(sceneOf(gameWithPlayerAt(center)), chiliInPhase("windup"))).toBe("charging");
  });

  test("a chili that dashes yells", () => {
    expect(enemyFace(sceneOf(gameWithPlayerAt(center)), chiliInPhase("dashing"))).toBe("grimace");
  });
});

describe("the boss on screen", () => {
  test("the boss puffs up before its ring, however far the mascot is", () => {
    const corner = { x: 60, y: 60 };
    const sprout = { ...createEnemy({ id: 1, kind: "sprout", position: { x: 940, y: 940 } }), gunCooldownTicks: 20 };

    expect(enemyFace(sceneOf(gameWithPlayerAt(corner)), sprout)).toBe("charging");
  });

  test("the banner of the fifth wave announces the Baron Chicon", () => {
    const game = { ...gameWithPlayerAt(center), waveNumber: 4, ticksBeforeNextWave: 1 };

    const scene = play(sceneOf(game), 1);

    expect(scene.effects).toContainEqual({ type: "boss", bosses: ["endive"], age: 0 });
  });
});

describe("the boss's jump on screen", () => {
  const sproutInPhase = (jump: Jump) => ({ ...createEnemy({ id: 1, kind: "sprout", position: east }), jump });
  const airborne: Jump = { phase: "airborne", ticksLeft: 10, from: east, target: center };

  test("the boss grimaces while it crouches and flies", () => {
    const scene = sceneOf(gameWithPlayerAt(center));

    const crouching = enemyFace(scene, sproutInPhase({ phase: "crouching", ticksLeft: 10, target: center }));
    const flying = enemyFace(scene, sproutInPhase(airborne));

    expect([crouching, flying]).toEqual(["grimace", "grimace"]);
  });

  test("its landing slams and shakes the square", () => {
    const game = { ...gameWithPlayerAt(center), enemies: [sproutInPhase({ ...airborne, ticksLeft: 1 })] };

    const scene = play(sceneOf(game), 1);

    expect(scene.effects.map((effect) => effect.type)).toEqual(expect.arrayContaining(["slam", "shake"]));
  });

  test("automatic shooting leaves the boss in the air alone", () => {
    const carrot = createEnemy({ id: 2, kind: "carrot", position: { x: 500, y: 900 } });
    const game = { ...gameWithPlayerAt(center), enemies: [sproutInPhase(airborne), carrot] };

    const aimedPosition = autoAimOf(game).shootAt;

    expect(aimedPosition).toEqual(carrot.position);
  });

  test("with the Fricadelle, aims only at a vegetable within the fricadelle's reach", () => {
    const withFricadelle = gameWithWeapon(gameWithPlayerAt(center), "fricadelle");
    const gameWithCarrotWithinReach = addEnemy(withFricadelle, "carrot", { x: center.x + UPGRADES.fricadelle.reach, y: 500 });
    const gameWithCarrotBeyondReach = addEnemy(withFricadelle, "carrot", { x: center.x + UPGRADES.fricadelle.reach + 1, y: 500 });

    const aimedWithin = autoAimOf(gameWithCarrotWithinReach).shootAt;
    const aimedBeyond = autoAimOf(gameWithCarrotBeyondReach).shootAt;

    expect(aimedWithin).toEqual(gameWithCarrotWithinReach.enemies[0].position);
    expect(aimedBeyond).toBeNull();
  });
});

describe("the camera of a scene", () => {
  test("starts on the mascot", () => {
    const scene = createScene(1);

    expect(scene.camera).toEqual(scene.game.player.position);
  });

  test("follows the mascot that walks away", () => {
    const start = createScene(1);

    const scene = play(start, 30, { ...IDLE, move: { x: 1, y: 0 } });

    expect(scene.camera.x).toBeGreaterThan(start.camera.x);
    expect(scene.camera.x).toBeLessThan(scene.game.player.position.x);
  });
});

describe("a tick played with the controls", () => {
  test("shoots at the point under the cursor, far from where the game started", () => {
    const start = createScene(1);
    const player = { x: 1900, y: 300 };
    const scene = { ...start, camera: sightCenter(player), game: gameWithPlayerAt(player) };
    const target = { x: 1600, y: 500 };
    const onMap = toView(target, SHOT_HEIGHT);
    const origin = cameraOrigin(scene.camera);
    const controls = createControls();
    controls.aimAt({ x: onMap.x - origin.x, y: onMap.y - origin.y });
    controls.pressTrigger();

    const [shot] = advanceSceneWithControls(scene, controls).game.shots;

    expect(shot.velocity.x).toBeCloseTo((-3 / Math.sqrt(13)) * KETCHUP.speed);
    expect(shot.velocity.y).toBeCloseTo((2 / Math.sqrt(13)) * KETCHUP.speed);
  });
});

describe("automatic shooting", () => {
  test("shoots at the enemy nearest to the mascot", () => {
    const gameWithFarEnemy = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 500, y: 900 });
    const scene = sceneOf(addEnemy(gameWithFarEnemy, "broccoli", { x: 700, y: 500 }));
    const controls = createControls();
    controls.pressKey("e");

    const [shot] = advanceSceneWithControls(scene, controls).game.shots;

    expect(shot.velocity.x).toBeCloseTo(KETCHUP.speed);
    expect(shot.velocity.y).toBeCloseTo(0);
  });

  test("shoots at a vegetable 600 away, centre to centre", () => {
    const scene = sceneOf(addEnemy(gameWithPlayerAt(center), "carrot", { x: 1100, y: 500 }));
    const controls = createControls();
    controls.pressKey("e");

    const { game } = advanceSceneWithControls(scene, controls);

    expect(game.shots).toHaveLength(1);
  });

  test("does not shoot when the nearest vegetable is farther than 600", () => {
    const scene = sceneOf(addEnemy(gameWithPlayerAt(center), "carrot", { x: 1101, y: 500 }));
    const controls = createControls();
    controls.pressKey("e");

    const { game } = advanceSceneWithControls(scene, controls);

    expect(game.shots).toEqual([]);
  });

  test("the space bar throws the burger at the nearest vegetable, even farther than 600", () => {
    const scene = sceneOf(addEnemy(gameWithPlayerAt(center), "carrot", { x: 1101, y: 500 }));
    const controls = createControls();
    controls.pressKey("e");

    controls.pressKey("Space");

    const { game } = advanceSceneWithControls(scene, controls);

    expect(game.thrownBurgers.map((burger) => burger.target)).toEqual([{ x: 1101, y: 500 }]);
  });
});

describe("what a tick did", () => {
  test("a scene carries the events of its last tick, for the sounds", () => {
    const scene = play(sceneOf(gameWithPlayerAt(center)), 1, { ...IDLE, shootAt: east });

    expect(scene.events).toEqual([{ type: "shotFired", shooter: "player", position: center }]);
  });

  test("a shot of the Pic à frites is a fork thrown, not a squirt fired", () => {
    const game = gameWithWeapon(gameWithPlayerAt(center), "picAFrites");

    const scene = play(sceneOf(game), 1, { ...IDLE, shootAt: east });

    expect(scene.events).toEqual([{ type: "forkThrown" }]);
  });
});

describe("the train behind a scene", () => {
  test("whistles during a game as it comes near the friterie", () => {
    const whistleFrame = Array.from({ length: 3600 }, (_, frame) => frame).find(isTrainWhistling) ?? 0;

    const scene = play({ ...createScene(1), frame: whistleFrame - 1 }, 1);

    expect(scene.events).toContainEqual({ type: "trainWhistle" });
  });
});

describe("the traces of the fight", () => {
  test("an onion that loses a layer sheds its peel", () => {
    const position = { x: 600, y: 500 };
    const start = addEnemy(gameWithPlayerAt(center), "onion", position);
    const atTheEndOfItsLayer = { ...start, enemies: [{ ...start.enemies[0], health: 7 }] };

    const scene = play(sceneOf(atTheEndOfItsLayer), 8, { ...IDLE, shootAt: position });

    expect(scene.effects.map((effect) => effect.type)).toContain("peel");
  });

  test("the Baron Chicon that sheds its leaves sends them flying", () => {
    const start = addEnemy(gameWithPlayerAt(center), "endive", east);
    const wounded = { ...start, enemies: [{ ...start.enemies[0], health: start.enemies[0].maxHealth / 2 }] };

    const scene = play(sceneOf(wounded), 1);

    expect(scene.effects.map((effect) => effect.type)).toContain("shedding");
  });

  test("a ketchup shot that hits leaves a stain on the floor", () => {
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 600, y: 500 });
    const fired = play(sceneOf(game), 1, { ...IDLE, shootAt: { x: 600, y: 500 } });

    const scene = play(fired, 10);

    expect(scene.stains).toHaveLength(1);
  });

  test("a fork of the Pic à frites that leaves the map leaves no ketchup behind", () => {
    const game = gameWithWeapon(gameWithPlayerAt({ x: 40, y: 500 }), "picAFrites");

    const fired = play(sceneOf(game), 1, { ...IDLE, shootAt: { x: 0, y: 500 } });
    const scene = play(fired, 10);

    expect(scene.stains).toEqual([]);
    expect(scene.effects.map((effect) => effect.type)).not.toContain("splash");
  });

  test("a fricadelle back in her hand leaves no ketchup behind", () => {
    const game = gameWithWeapon(gameWithPlayerAt(center), "fricadelle");

    const fired = play(sceneOf(game), 1, { ...IDLE, shootAt: east });
    const scene = play(fired, 2 * OUTWARD_TICKS);

    expect(scene.game.shots).toEqual([]);
    expect(scene.stains).toEqual([]);
    expect(scene.effects.map((effect) => effect.type)).not.toContain("splash");
  });

  test("a beaten enemy vanishes with an effect that then goes away", () => {
    const position = { x: 500 + DROPS.radius + ENEMIES.broccoli.radius + 100, y: 500 };
    const start = addEnemy(gameWithPlayerAt(center), "broccoli", position);
    const weakened = { ...start, enemies: [{ ...start.enemies[0], health: 1 }] };

    const beaten = play(sceneOf(weakened), 10, { ...IDLE, shootAt: position });
    const later = play(beaten, 90);

    expect(beaten.effects.map((effect) => effect.type)).toContain("vanish");
    expect(later.effects.map((effect) => effect.type)).not.toContain("vanish");
  });
});

describe("what the weapons' own upgrades show", () => {
  const effectTypesOf = (scene: Scene) => scene.effects.map((effect) => effect.type);

  test("the Fricadelle spéciale that bursts splashes sauce as far as it hurts", () => {
    const game = gameWithUpgrades(gameWithPlayerAt(center), { fricadelle: 1, fricadelleSpeciale: 1 });
    const thrown = play(sceneOf(game), 1, { ...IDLE, shootAt: east });

    const scene = play(thrown, OUTWARD_TICKS);

    const farEnd = { x: center.x + UPGRADES.fricadelle.reach, y: center.y };
    expect(scene.effects).toContainEqual({ type: "sauceBurst", position: farEnd, radius: UPGRADES.fricadelleSpeciale.burstRadius, age: 0 });
  });

  test("a vegetable pushed back by a fork leaves a trail from where it stood", () => {
    const start = addEnemy(gameWithUpgrades(gameWithPlayerAt(center), { picAFrites: 1, forkPush: 1 }), "onion", { x: 600, y: 500 });
    const fired = play(sceneOf(start), 1, { ...IDLE, shootAt: east });

    let scene = fired;
    for (let tick = 0; tick < 10 && !effectTypesOf(scene).includes("pushStreaks"); tick++) {
      scene = play(scene, 1);
    }

    const [onion] = scene.game.enemies;
    const positionBeforePush = { x: onion.position.x - UPGRADES.forkPush.distance, y: onion.position.y };
    expect(scene.effects).toContainEqual({ type: "pushStreaks", positionBeforePush, position: onion.position, age: 0 });
  });

  test("a boss hit by a fork leaves no trail", () => {
    const start = addEnemy(gameWithUpgrades(gameWithPlayerAt(center), { picAFrites: 1, forkPush: 1 }), "sprout", { x: 600, y: 500 });
    const fired = play(sceneOf(start), 1, { ...IDLE, shootAt: east });

    const scene = play(fired, 5);

    expect(scene.game.enemies[0].health).toBeLessThan(ENEMIES.sprout.health);
    expect(effectTypesOf(scene)).not.toContain("pushStreaks");
  });
});

describe("the mascot that sprints", () => {
  const sprinting: TickInput = { ...IDLE, move: { x: 1, y: 0 }, isSprintKeyHeld: true };
  const start = () => sceneOf(gameWithPlayerAt(center));

  test("shows that it runs while the sprint lasts", () => {
    const running = play(start(), 10, sprinting);
    const walking = play(running, 1, { ...sprinting, isSprintKeyHeld: false });

    expect(running.mascot.runningToward).toBe(1);
    expect(walking.mascot.runningToward).toBeNull();
  });

  test("raises dust behind it", () => {
    const scene = play(start(), 10, sprinting);

    expect(scene.effects.map((effect) => effect.type)).toContain("dust");
  });

  test("is heard once as it starts running", () => {
    const first = play(start(), 1, sprinting);
    const next = play(first, 1, sprinting);

    expect(first.events).toContainEqual({ type: "sprintStart" });
    expect(next.events).not.toContainEqual({ type: "sprintStart" });
  });
});

describe("the face of a broccoli", () => {
  const faceWithCooldown = (gunCooldownTicks: number, distance: number) => {
    const broccoli = { ...createEnemy({ id: 1, kind: "broccoli", position: { x: center.x + distance, y: center.y } }), gunCooldownTicks };
    // Ni clignement ni grimace à cette image.
    const scene = { ...sceneOf({ ...gameWithPlayerAt(center), enemies: [broccoli] }), frame: 40 };

    return enemyFace(scene, broccoli);
  };

  test("is charging over the 36 ticks before it throws, with the mascot within range", () => {
    expect([faceWithCooldown(36, 510), faceWithCooldown(37, 510), faceWithCooldown(36, 530)]).toEqual(["charging", "angry", "angry"]);
  });
});

describe("the face of the Baron Chicon", () => {
  const faceBeforeAFan = (position: { x: number; y: number }) => {
    const baron = { ...createEnemy({ id: 1, kind: "endive", position }), gunCooldownTicks: 30 };
    // Ni clignement ni grimace à cette image.
    const scene = { ...sceneOf({ ...gameWithPlayerAt(center), enemies: [baron] }), frame: 40 };

    return enemyFace(scene, baron);
  };

  test("is charging before a fan while he is on screen, however far", () => {
    const farOnScreen = { x: center.x + 1200, y: center.y };
    const offScreen = { x: center.x + 1300, y: center.y };

    expect([faceBeforeAFan(farOnScreen), faceBeforeAFan(offScreen)]).toEqual(["charging", "angry"]);
  });
});

describe("the face of the mushroom", () => {
  test("is charging before a spore patch, however far the mascot is", () => {
    const farFromMascot = { x: center.x + 1200, y: center.y };
    const mushroom = { ...createEnemy({ id: 1, kind: "mushroom", position: farFromMascot }), gunCooldownTicks: 30 };
    // Ni clignement ni grimace à cette image.
    const scene = { ...sceneOf({ ...gameWithPlayerAt(center), enemies: [mushroom] }), frame: 40 };

    const face = enemyFace(scene, mushroom);

    expect(face).toBe("charging");
  });
});

test("a broccoli that throws a floret is not shown shedding its leaves as the endive does", () => {
  const broccoli = { ...createEnemy({ id: 1, kind: "broccoli", position: { x: center.x + 300, y: center.y } }), gunCooldownTicks: 1 };

  const scene = play(sceneOf({ ...gameWithPlayerAt(center), enemies: [broccoli] }), 1);

  expect(scene.game.enemies[0].kind).toBe("broccoliTwoFlorets");
  expect(scene.effects.filter(({ type }) => type === "shedding")).toEqual([]);
});
