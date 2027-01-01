import { AmmunitionKind, BossKind, DropKind, DROPS, Enemy, EnemyKind, FIRE_TRAIL, FLORET_GUN, KETCHUP, ONION_CLOUD, OnionCloud, Point, sightCenter, SPORE_PATCH, SporeExposure, TICKS_PER_SECOND, UPGRADES } from "../../../game";
import { createEnemy } from "../../../game/enemies";
import { offScreenArrows } from "../arrows";
import { trainHeadAt } from "../train";
import { gameWithPlayerAt, gameWithWeapon } from "../../../game/testGames";
import { BACKDROP_AREA, cameraOrigin, SHAKE_REACH } from "../camera";
import { toView, VIEW } from "../projection";
import { createScene, Scene } from "../scene";
import { createBackdrop, drawScene } from "./drawScene";
import { installFakeCanvas } from "./fakeCanvas";
import { Ctx, PALETTE } from "./pen";
import { drawVegetable } from "./vegetables";
import { createSpriteCache, KeptDrawing, SpriteCache, SpritePlace } from "./spriteCache";

const center = { x: 500, y: 500 };
const flyingShot = { kind: "ketchup" as const, id: 1, position: { x: 800, y: 500 }, velocity: { x: 12, y: 0 } };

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
  scenes.forEach((scene) => drawScene(ctx, scene, { backdrop: lostBackdrop, cursor: center, showsCrosshair: false, spriteCache: createSpriteCache(1) }));

  return canvases.contextOf(canvas).picture();
};

const pictureOfFrame = (scene: Scene, backdrop: HTMLCanvasElement) => {
  const canvas = document.createElement("canvas");
  const { ctx } = canvases.contextOf(canvas);
  drawScene(ctx, scene, { backdrop, cursor: center, showsCrosshair: false, spriteCache: createSpriteCache(1) });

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

describe("the backdrop of the larger map", () => {
  test("reaches past every view the camera can take, a shake included", () => {
    const coordinates = [0, 500, 1000, 1500, 2000];
    const cameras = coordinates.flatMap((x) => coordinates.map((y) => sightCenter({ x, y })));

    const uncovered = cameras.map(cameraOrigin).filter(
      ({ x, y }) =>
        x - SHAKE_REACH < BACKDROP_AREA.x ||
        y - SHAKE_REACH < BACKDROP_AREA.y ||
        x + VIEW.width + SHAKE_REACH > BACKDROP_AREA.x + BACKDROP_AREA.width ||
        y + VIEW.height + SHAKE_REACH > BACKDROP_AREA.y + BACKDROP_AREA.height,
    );

    expect(uncovered).toEqual([]);
  });

  // Le décor couvre près de six écrans : à la densité 2, il prendrait 90 Mo de mémoire.
  test("is drawn at a lower pixel ratio than a dense screen", () => {
    const backdrop = createBackdrop(2);

    expect(backdrop.width).toBe(Math.floor(BACKDROP_AREA.width * 1.5));
    expect(backdrop.height).toBe(Math.floor(BACKDROP_AREA.height * 1.5));
  });
});

// Ce que la scène écrit, les lignes d'un panneau mises bout à bout.
const writtenIn = (picture: string[]) =>
  picture
    .map((mark) => JSON.parse(mark))
    .filter(([method]) => method === "fillText")
    .map(([, text]) => text)
    .join(" ");

describe("the signs on the map", () => {
  test("say the four jokes of the square, beside the price board", () => {
    const written = writtenIn(pictureAfter(sceneWithoutShot));

    expect(written).toContain("LÉGUME DU JOUR : LA POMME DE TERRE");
    expect(written).toContain("GARANTI SANS VITAMINES DEPUIS 1987");
    expect(written).toContain("5 FRUITS ET LÉGUMES PAR JOUR ? PAS ICI.");
    expect(written).toContain("SALADE : EN RUPTURE DEPUIS L'OUVERTURE");
    expect(written).toContain("FRITES 3,00 SAUCE 0,90 SALADE 0,00");
  });

  test("praise the living soil beside the potato fields", () => {
    expect(writtenIn(pictureAfter(sceneWithoutShot))).toContain("SOL VIVANT, FRITES HEUREUSES");
  });

  test("no longer protest against vegetables", () => {
    const written = writtenIn(pictureAfter(sceneWithoutShot));

    expect(written).not.toContain("NON AUX");
  });
});

describe("the banner of a wave", () => {
  const bannerOf = (wave: number) => writtenIn(pictureAfter({ ...sceneWithoutShot, effects: [{ type: "wave", wave, age: 20 }] }));

  test.each([
    { wave: 1, newcomer: "la carotte" },
    { wave: 2, newcomer: "le brocoli" },
    { wave: 3, newcomer: "le maïs" },
    { wave: 4, newcomer: "la tomate" },
    { wave: 6, newcomer: "les petits pois" },
    { wave: 7, newcomer: "le piment" },
    { wave: 8, newcomer: "l'oignon" },
    { wave: 11, newcomer: "le champignon" },
    { wave: 13, newcomer: "l'ail" },
  ])("names the newcomer of wave $wave", ({ wave, newcomer }) => {
    expect(bannerOf(wave)).toContain(`Nouveau : ${newcomer} !`);
  });

  test("names no newcomer once every kind has come", () => {
    expect(bannerOf(14)).not.toContain("Nouveau");
  });
});

describe("the banner of the bosses", () => {
  const bannerOf = (bosses: BossKind[]) => writtenIn(pictureAfter({ ...sceneWithoutShot, effects: [{ type: "boss", bosses, age: 20 }] }));

  test("announces a boss that comes alone", () => {
    expect(bannerOf(["sprout"])).toContain("Le Roi Chou arrive !");
  });

  test("announces the two bosses that come together", () => {
    expect(bannerOf(["sprout", "endive"])).toContain("Le Roi et le Baron arrivent !");
  });
});

// Le décalage sous lequel chaque trait d'une image est peint.
const shiftsIn = (picture: string[], method: string) =>
  picture
    .map((mark) => JSON.parse(mark))
    .filter(([painted]) => painted === method)
    .map((mark) => mark[mark.length - 1].shift);

const sceneWithEnemyAt = (position: Point): Scene => ({
  ...sceneWithoutShot,
  game: { ...gameWithPlayerAt(center), tick: 1, enemies: [createEnemy({ id: 1, kind: "carrot", position })] },
});

describe("what a frame shows of the larger map", () => {
  test("is the part where the camera is", () => {
    const camera = { x: 1400, y: 600 };

    const picture = pictureOfFrame({ ...sceneWithoutShot, camera }, createBackdrop(1));

    const { x, y } = cameraOrigin(camera);
    // La première image posée est celle du décor fixe.
    expect(shiftsIn(picture, "drawImage")[0]).toEqual({ x: -x, y: -y });
  });

  test("has an arrow at the edge for an enemy out of view", () => {
    const scene = sceneWithEnemyAt({ x: 1900, y: 1900 });

    const picture = pictureOfFrame(scene, document.createElement("canvas"));

    const [{ x, y }] = offScreenArrows(scene.game, cameraOrigin(scene.camera));
    expect(shiftsIn(picture, "fill")).toContainEqual({ x, y });
  });

  test("has the station behind the friterie", () => {
    const written = writtenIn(canvases.contextOf(createBackdrop(1)).picture());

    expect(written).toContain("GARE");
  });

  // Le train est fait de bien plus de formes que ce qui change d'une image à l'autre dans le reste du décor.
  test("has the train while it passes", () => {
    const passingFrame = Array.from({ length: 3600 }, (_, frame) => frame).find((frame) => trainHeadAt(frame) !== null) ?? 0;

    const before = pictureOfFrame({ ...sceneWithoutShot, frame: passingFrame - 1 }, document.createElement("canvas"));
    const during = pictureOfFrame({ ...sceneWithoutShot, frame: passingFrame }, document.createElement("canvas"));

    expect(during.length - before.length).toBeGreaterThan(50);
  });
});

const sceneWithEnemyShots = (kinds: AmmunitionKind[]): Scene => {
  const enemyShots = kinds.map((kind, index) => ({ id: index + 1, kind, position: { x: 800, y: 500 + 30 * index }, velocity: { x: 5, y: 0 } }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), enemyShots } };
};

describe("a piece of popcorn", () => {
  test("is drawn unlike a kernel", () => {
    const picture = pictureOfFrame(sceneWithEnemyShots(["popcorn"]), document.createElement("canvas"));

    expect(picture).not.toEqual(pictureOfFrame(sceneWithEnemyShots(["kernel"]), document.createElement("canvas")));
  });
});

// Les couleurs des aplats peints par `draw`, dans l'ordre.
const fillColorsPaintedBy = (draw: (ctx: Ctx) => void) => {
  const colors: string[] = [];
  const { ctx } = canvases.contextOf(document.createElement("canvas"));
  const fill = ctx.fill.bind(ctx);
  ctx.fill = ((path: Path2D) => {
    colors.push(String(ctx.fillStyle));
    fill(path);
  }) as typeof ctx.fill;
  draw(ctx);

  return colors;
};

// Le nombre d'aplats du vert des fleurons sur ce brocoli.
const floretFillCountOf = (kind: EnemyKind) => {
  const pose = { x: 0, y: 0, face: "angry" as const, facing: 1 as const, frame: 0, seed: 0, isWalking: false, isStuck: false, isSwollen: false, lostLayers: 0, isThrowing: false };
  const colors = fillColorsPaintedBy((ctx) => drawVegetable(ctx, kind, pose));

  return colors.filter((color) => color === PALETTE.broccoli).length;
};

describe("a broccoli that throws its head", () => {
  test("shows fewer florets at each stage, and none once it is a bare stalk", () => {
    const counts = (["broccoli", "broccoliTwoFlorets", "broccoliCrownOnly", "broccoliStalk"] as const).map(floretFillCountOf);

    expect(counts[0]).toBeGreaterThan(counts[1]);
    expect(counts[1]).toBeGreaterThan(counts[2]);
    expect(counts[2]).toBeGreaterThan(0);
    expect(counts[3]).toBe(0);
  });

  // La mascotte à portée, et le brocoli qui vient d'être touché : son visage ne dit pas qu'il va tirer.
  const sceneWithHitBroccoli = (gunCooldownTicks: number): Scene => {
    const broccoli = { ...createEnemy({ id: 1, kind: "broccoli", position: { x: center.x + 300, y: center.y } }), gunCooldownTicks };

    return {
      ...sceneWithoutShot,
      game: { ...gameWithPlayerAt(center), tick: 1, enemies: [broccoli] },
      enemyLooks: { 1: { hurtTicks: 10, isWalking: false, facing: -1 } },
    };
  };

  test("lifts a floret off its head before it throws it, even while it is being hit", () => {
    const picture = pictureOfFrame(sceneWithHitBroccoli(FLORET_GUN.windupTicks), document.createElement("canvas"));

    expect(picture).not.toEqual(pictureOfFrame(sceneWithHitBroccoli(FLORET_GUN.windupTicks + 1), document.createElement("canvas")));
  });
});

const sceneWithFireBallFlying = (velocity: Point, { frame = 0 } = {}): Scene => {
  const fireBall = { id: 1, kind: "fireBall" as const, position: { x: 800, y: 500 }, velocity };

  return { ...sceneWithoutShot, frame, game: { ...gameWithPlayerAt(center), enemyShots: [fireBall] } };
};

const fireBallKeyOf = (scene: Scene): string => picturesOf(scene, "fireBall ")[0].drawing.key;

describe("a fire ball", () => {
  test("is drawn with other shapes than a tomato seed", () => {
    // Les chemins peints, sans leur couleur ni leur place.
    const shapesOf = (kind: AmmunitionKind) =>
      pictureOfFrame(sceneWithEnemyShots([kind]), document.createElement("canvas"))
        .map((mark) => JSON.parse(mark))
        .filter(([method]) => method === "fill" || method === "stroke")
        .map(([, path]) => path);

    const fireBallShapes = shapesOf("fireBall");

    expect(fireBallShapes).not.toEqual(shapesOf("seed"));
  });

  test("points the way it flies", () => {
    const flyingEast = sceneWithFireBallFlying({ x: 5, y: 0 });
    const flyingSouth = sceneWithFireBallFlying({ x: 0, y: 5 });

    const eastKey = fireBallKeyOf(flyingEast);

    expect(eastKey).not.toBe(fireBallKeyOf(flyingSouth));
  });

  test("flickers: it changes picture from one moment to the next", () => {
    const now = sceneWithFireBallFlying({ x: 5, y: 0 }, { frame: 0 });
    const later = sceneWithFireBallFlying({ x: 5, y: 0 }, { frame: 6 });

    const keyNow = fireBallKeyOf(now);

    expect(keyNow).not.toBe(fireBallKeyOf(later));
  });

  // Les deux images entre lesquelles la boule vacille.
  test("keeps only two pictures for all the balls that fly the same way", () => {
    const sixFireBalls = sceneWithEnemyShots(new Array<AmmunitionKind>(6).fill("fireBall"));

    const pictureKeys = [0, 6].flatMap((frame) => picturesOf({ ...sixFireBalls, frame }, "fireBall ").map(({ drawing }) => drawing.key));

    expect(pictureKeys).toHaveLength(12);
    expect(new Set(pictureKeys).size).toBe(2);
  });

  test("shows the picture of another ball once the paints of the frame are spent", () => {
    const fireBallVelocities = [{ x: 5, y: 0 }, { x: 0, y: 5 }, { x: -5, y: 0 }, { x: 0, y: -5 }, { x: 5, y: 5 }];
    const enemyShots = fireBallVelocities.map((velocity, index) => ({ id: index + 1, kind: "fireBall" as const, position: { x: 800, y: 500 }, velocity }));
    const fireBallsFlyingFiveWays: Scene = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), enemyShots } };

    const paintCountWithFiveBalls = countPaints(fireBallsFlyingFiveWays);
    const paintCountWithoutShot = countPaints(sceneWithEnemyShots([]));

    expect(paintCountWithFiveBalls - paintCountWithoutShot).toBeLessThan(fireBallVelocities.length);
  });
});

describe.each(["floret", "crown", "smallFloret"] as const)("a %s in flight", (kind) => {
  test("is painted once, then pasted on the next frames", () => {
    const paintCountWithOne = countPaints(sceneWithEnemyShots([kind]), sceneWithEnemyShots([kind]));
    const paintCountWithoutShot = countPaints(sceneWithEnemyShots([]), sceneWithEnemyShots([]));

    expect(paintCountWithOne - paintCountWithoutShot).toBe(1);
  });

  test("costs no more paints when there are six", () => {
    const paintCountOfSix = countPaints(sceneWithEnemyShots(new Array<AmmunitionKind>(6).fill(kind)));

    expect(paintCountOfSix).toBe(countPaints(sceneWithEnemyShots([kind])));
  });
});

// Le nombre de dessins que le `SpriteCache` doit tracer pour afficher ces scènes l'une après l'autre.
const countPaints = (...scenes: Scene[]): number => {
  const spriteCache = createSpriteCache(1);
  let paintCount = 0;
  const countingCache: SpriteCache = {
    startFrame: spriteCache.startFrame,
    draw: (ctx, drawing, place) => {
      const paint: typeof drawing.paint = (spriteCtx) => {
        paintCount += 1;
        drawing.paint(spriteCtx);
      };
      spriteCache.draw(ctx, { ...drawing, paint }, place);
    },
  };
  const { ctx } = canvases.contextOf(document.createElement("canvas"));
  scenes.forEach((scene) => drawScene(ctx, scene, { backdrop: document.createElement("canvas"), cursor: center, showsCrosshair: false, spriteCache: countingCache }));

  return paintCount;
};

describe("the badges of the arrows", () => {
  // Trop loin pour que le légume lui-même soit dessiné : il ne reste que sa flèche.
  const farAway = { x: 100, y: 1900 };

  test("a badge is painted once, then pasted on the next frames", () => {
    const sceneWithArrow = sceneWithEnemyAt(farAway);

    const sceneWithoutArrow: Scene = { ...sceneWithArrow, game: { ...sceneWithArrow.game, enemies: [] } };

    const paintCountWithArrow = countPaints(sceneWithArrow, { ...sceneWithArrow, frame: 1 });
    const paintCountWithoutArrow = countPaints(sceneWithoutArrow, { ...sceneWithoutArrow, frame: 1 });

    expect(paintCountWithArrow - paintCountWithoutArrow).toBe(1);
  });

  test("each kind of vegetable has its own badge", () => {
    const enemies = [createEnemy({ id: 1, kind: "carrot", position: farAway }), createEnemy({ id: 2, kind: "corn", position: farAway })];
    const sceneWithArrows: Scene = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, enemies } };
    const sceneWithoutArrow: Scene = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1 } };

    const paintCountWithArrow = countPaints(sceneWithArrows);
    const paintCountWithoutArrow = countPaints(sceneWithoutArrow);

    expect(paintCountWithArrow - paintCountWithoutArrow).toBe(2);
  });

  test("the badge of a boss still swells and shrinks", () => {
    const boss = createEnemy({ id: 1, kind: "sprout", position: farAway });
    const sceneWithArrow: Scene = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, enemies: [boss] } };
    const sceneWithoutArrow: Scene = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1 } };

    // À l'image 8, le médaillon est presque à sa plus grande taille.
    const paintCountWithArrow = countPaints(sceneWithArrow, { ...sceneWithArrow, frame: 8 });
    const paintCountWithoutArrow = countPaints(sceneWithoutArrow, { ...sceneWithoutArrow, frame: 8 });

    expect(paintCountWithArrow - paintCountWithoutArrow).toBe(2);
  });
});

const underMayo = (scene: Scene): Scene => ({ ...scene, game: { ...scene.game, boostTicks: { mayo: 100, samurai: 0 } } });

describe("the puddles of mayonnaise", () => {
  const scene = sceneWithEnemyAt(center);
  const sceneUnderMayo = underMayo(scene);

  test("a puddle is painted once, then pasted on the next frames", () => {
    const paintCountUnderMayo = countPaints(sceneUnderMayo, sceneUnderMayo);
    const paintCountWithoutMayo = countPaints(scene, scene);

    expect(paintCountUnderMayo - paintCountWithoutMayo).toBe(1);
  });

  test("a puddle that widens and narrows is not painted again", () => {
    // À l'image 900, aucun train ne passe, le légume reprend la pose et la tête du début, et la flaque n'a plus la même largeur.
    const later: Scene = { ...scene, frame: 900 };
    const laterUnderMayo: Scene = { ...sceneUnderMayo, frame: 900 };

    const paintCountUnderMayo = countPaints(sceneUnderMayo, laterUnderMayo);
    const paintCountWithoutMayo = countPaints(scene, later);

    expect(paintCountUnderMayo - paintCountWithoutMayo).toBe(1);
  });
});

describe("a crowd caught in mayonnaise", () => {
  const crowdOf = (size: number): Scene => {
    const enemies = Array.from({ length: size }, (_, index) => createEnemy({ id: index + 1, kind: "carrot", position: center }));

    return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, enemies } };
  };

  // Ce que coûte, en tracés, la première image sous mayonnaise.
  const paintCountOfFirstMayoFrame = (crowd: Scene) => countPaints(crowd, underMayo(crowd)) - countPaints(crowd);

  test("costs no more paints at once when it is larger", () => {
    const paintCountForSmallCrowd = paintCountOfFirstMayoFrame(crowdOf(2));
    const paintCountForLargeCrowd = paintCountOfFirstMayoFrame(crowdOf(30));

    expect(paintCountForLargeCrowd).toBe(paintCountForSmallCrowd);
  });
});

describe("the frames drawn one after the other", () => {
  // Les tracés qu'ajoute une image dessinée assez tard pour qu'un légume ait changé de pose.
  const paintCountOfLaterFrame = (scene: Scene) => countPaints(scene, { ...scene, frame: 2 }) - countPaints(scene);

  test("each frame can paint a new pose", () => {
    const scene = sceneWithEnemyAt(center);
    const sceneWithoutEnemy: Scene = { ...scene, game: { ...scene.game, enemies: [] } };

    const paintCountWithEnemy = paintCountOfLaterFrame(scene);
    const paintCountOfDecorAlone = paintCountOfLaterFrame(sceneWithoutEnemy);

    expect(paintCountWithEnemy - paintCountOfDecorAlone).toBe(1);
  });
});

const fillColorsOf = (scene: Scene) =>
  fillColorsPaintedBy((ctx) =>
    drawScene(ctx, scene, { backdrop: document.createElement("canvas"), cursor: center, showsCrosshair: false, spriteCache: createSpriteCache(1) }),
  );

const ketchupFillCount = (scene: Scene) => fillColorsOf(scene).filter((color) => color === PALETTE.ketchup).length;

// La mascotte n'a plus de tir, et il lui reste ce nombre de ticks de rechargement : 0 quand elle ne recharge pas.
const sceneWithReloadTicksLeft = (reloadTicksLeft: number, game = gameWithPlayerAt(center)): Scene => ({
  ...sceneWithoutShot,
  game: { ...game, player: { ...game.player, shotsLeft: 0, reloadTicksLeft } },
});

describe("Bintje during a reload", () => {
  test("holds her pot another way than when she does not reload", () => {
    const idle = sceneWithReloadTicksLeft(0);
    const reloading = sceneWithReloadTicksLeft(KETCHUP.reloadTicks / 2);

    const picture = pictureOfFrame(reloading, document.createElement("canvas"));

    expect(picture).not.toEqual(pictureOfFrame(idle, document.createElement("canvas")));
  });

  // Seule la main du pot est un aplat de la couleur des bras.
  test("passes the hand of the pot behind the cone", () => {
    const idle = fillColorsOf(sceneWithReloadTicksLeft(0));
    const halfway = fillColorsOf(sceneWithReloadTicksLeft(KETCHUP.reloadTicks / 2));

    expect(idle.indexOf(PALETTE.arm)).toBeGreaterThan(idle.indexOf(PALETTE.cone));
    expect(halfway).toContain(PALETTE.arm);
    expect(halfway.indexOf(PALETTE.arm)).toBeLessThan(halfway.indexOf(PALETTE.cone));
  });

  test("puts away a pot with no ketchup in it, and brings out one full of it", () => {
    const puttingAway = ketchupFillCount(sceneWithReloadTicksLeft((KETCHUP.reloadTicks * 3) / 4));
    const bringingOut = ketchupFillCount(sceneWithReloadTicksLeft(KETCHUP.reloadTicks / 4));

    expect(bringingOut).toBe(puttingAway + 1);
  });
});

// La transparence sous laquelle chaque image gardée est posée.
const pasteOpacitiesOf = (scene: Scene) => {
  const opacities: number[] = [];
  const { ctx } = canvases.contextOf(document.createElement("canvas"));
  ctx.drawImage = (() => void opacities.push(ctx.globalAlpha ?? 1)) as typeof ctx.drawImage;
  drawScene(ctx, scene, { backdrop: document.createElement("canvas"), cursor: center, showsCrosshair: false, spriteCache: createSpriteCache(1) });

  return opacities;
};

const sceneWithOnionClouds = (onionClouds: OnionCloud[]): Scene => ({ ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, onionClouds } });

const flyingCloudAt = (position: Point, id = 1): OnionCloud => ({ id, phase: "flying", position });

const cloudOnHer = (ticksLeft: number, id = 1): OnionCloud => ({ id, phase: "stuck", ticksLeft });

// Les images gardées dont la clé commence par `keyStart`, avec la place où la scène les colle.
const picturesOf = (scene: Scene, keyStart: string) => {
  const spriteCache = createSpriteCache(1);
  const pictures: { drawing: KeptDrawing; place: SpritePlace }[] = [];
  const recordingCache: SpriteCache = {
    startFrame: spriteCache.startFrame,
    draw: (ctx, drawing, place) => {
      if (drawing.key.startsWith(keyStart)) {
        pictures.push({ drawing, place });
      }
      spriteCache.draw(ctx, drawing, place);
    },
  };
  const { ctx } = canvases.contextOf(document.createElement("canvas"));
  drawScene(ctx, scene, { backdrop: document.createElement("canvas"), cursor: center, showsCrosshair: false, spriteCache: recordingCache });

  return pictures;
};

// Où la scène colle les images gardées dont la clé commence par `keyStart`.
const placesOfPictures = (scene: Scene, keyStart: string): SpritePlace[] => picturesOf(scene, keyStart).map(({ place }) => place);

describe("a flying onion cloud", () => {
  const besideHer = { x: center.x + 200, y: center.y };

  test("is painted once, then pasted as it flies", () => {
    const scene = sceneWithOnionClouds([flyingCloudAt(besideHer)]);
    const laterScene = sceneWithOnionClouds([flyingCloudAt({ x: center.x + 100, y: center.y })]);
    const sceneWithoutCloud = sceneWithOnionClouds([]);

    const paintCountWithCloud = countPaints(scene, { ...laterScene, frame: 900 });
    const paintCountWithoutCloud = countPaints(sceneWithoutCloud, { ...sceneWithoutCloud, frame: 900 });

    // La tête du nuage et la bouffée de sa traîne.
    expect(paintCountWithCloud - paintCountWithoutCloud).toBe(2);
  });

  test("costs no more paints when there are twelve", () => {
    const twelveClouds = Array.from({ length: 12 }, (_, index) => flyingCloudAt({ x: center.x + 20 * index, y: center.y }, index + 1));

    const paintCountOfTwelve = countPaints(sceneWithOnionClouds(twelveClouds));
    const paintCountOfOne = countPaints(sceneWithOnionClouds([flyingCloudAt(besideHer)]));

    expect(paintCountOfTwelve).toBe(paintCountOfOne);
  });

  test.each([
    { from: "the east", position: { x: center.x + 200, y: center.y - 200 }, trailDirectionX: 1 },
    { from: "the west", position: { x: center.x - 200, y: center.y + 200 }, trailDirectionX: -1 },
  ])("trails its puffs behind it when it comes from $from of the screen", ({ position, trailDirectionX }) => {
    const scene = sceneWithOnionClouds([flyingCloudAt(position)]);

    const [head] = placesOfPictures(scene, "onion cloud head");
    const puffs = placesOfPictures(scene, "onion cloud puff");

    expect(puffs).toHaveLength(3);
    expect(puffs.every((puff) => (puff.x - head.x) * trailDirectionX > 0)).toBe(true);
  });
});

describe("the onion cloud on Bintje", () => {
  const fullStuckTicks = ONION_CLOUD.stuckTicks;

  test("hangs over her head", () => {
    const [cloud] = placesOfPictures(sceneWithOnionClouds([cloudOnHer(fullStuckTicks)]), "onion cloud on her");

    expect(cloud.x).toBe(toView(center).x);
    expect(cloud.y).toBeLessThan(toView(center).y - 90);
  });

  test("moves with her", () => {
    const scene = sceneWithOnionClouds([cloudOnHer(fullStuckTicks)]);
    const elsewhere = { x: center.x + 100, y: center.y };
    const movedScene = { ...scene, game: { ...scene.game, player: { ...scene.game.player, position: elsewhere } } };

    const [cloud] = placesOfPictures(movedScene, "onion cloud on her");

    expect(cloud.x).toBe(toView(elsewhere).x);
  });

  test("fades as its time runs out", () => {
    const fresh = pasteOpacitiesOf(sceneWithOnionClouds([cloudOnHer(fullStuckTicks)]));
    const ending = pasteOpacitiesOf(sceneWithOnionClouds([cloudOnHer(3)]));

    expect(Math.min(...ending)).toBeLessThan(Math.min(...fresh) / 2);
  });

  test("is drawn once when several are on her, and fades with the last of them", () => {
    const sceneWithTwo = sceneWithOnionClouds([cloudOnHer(3, 1), cloudOnHer(fullStuckTicks, 2)]);
    const sceneWithTheLast = sceneWithOnionClouds([cloudOnHer(fullStuckTicks, 2)]);

    const picture = pictureAfter(sceneWithTwo);

    expect(picture).toEqual(pictureAfter(sceneWithTheLast));
  });
});

describe("Bintje and the onion clouds", () => {
  test("cries while one is on her", () => {
    const colors = fillColorsOf(sceneWithOnionClouds([cloudOnHer(ONION_CLOUD.stuckTicks)]));

    expect(colors).toContain(PALETTE.tear);
  });

  test("keeps dry eyes while one is still flying", () => {
    const besideHer = { x: center.x + 300, y: center.y };

    const colors = fillColorsOf(sceneWithOnionClouds([flyingCloudAt(besideHer)]));

    expect(colors).not.toContain(PALETTE.tear);
  });
});

const freshPatchTicks = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;

const sceneWithPatches = (positions: Point[], { ticksLeft = SPORE_PATCH.bloomTicks } = {}): Scene => {
  const sporePatches = positions.map((position, index) => ({ id: index + 1, position, ticksLeft }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, sporePatches } };
};

// La demi-largeur à l'écran d'un disque au sol de ce rayon.
const drawnHalfWidthOf = (radius: number): number => toView({ x: radius * Math.SQRT1_2, y: -radius * Math.SQRT1_2 }).x;

// La marge que l'image d'une plaque garde autour de sa zone reste sous cette limite : le rayon d'un lobe, arrondi au pixel supérieur.
const MAX_MARGIN_AROUND_PATCH = 15;

describe("a spore patch", () => {
  test.each([
    { state: "warning", key: "spore warning", ticksLeft: freshPatchTicks },
    { state: "bloomed", key: "spore patch", ticksLeft: SPORE_PATCH.bloomTicks },
  ])("that is $state is drawn as far as 130 from its middle", ({ key, ticksLeft }) => {
    const [patchPicture] = picturesOf(sceneWithPatches([center], { ticksLeft }), key);

    const zoneHalfWidth = drawnHalfWidthOf(130);
    expect(patchPicture.drawing.box.right).toBeGreaterThanOrEqual(zoneHalfWidth);
    expect(patchPicture.drawing.box.right).toBeLessThan(zoneHalfWidth + MAX_MARGIN_AROUND_PATCH);
  });

  test.each([
    { state: "warning", ticksLeft: freshPatchTicks },
    { state: "bloomed", ticksLeft: SPORE_PATCH.bloomTicks },
  ])("that is $state is painted once, then pasted on the next frames", ({ ticksLeft }) => {
    const scene = sceneWithPatches([center], { ticksLeft });
    const sceneWithoutPatch = sceneWithPatches([]);

    const paintCountWithPatch = countPaints(scene, { ...scene, frame: 900 });
    const paintCountWithoutPatch = countPaints(sceneWithoutPatch, { ...sceneWithoutPatch, frame: 900 });

    expect(paintCountWithPatch - paintCountWithoutPatch).toBe(1);
  });

  test("costs no more paints when there are six", () => {
    const sixPositions = [0, 1, 2, 3, 4, 5].map((index) => ({ x: center.x + 30 * index, y: center.y }));

    const paintCountOfSix = countPaints(sceneWithPatches(sixPositions));
    const paintCountOfOne = countPaints(sceneWithPatches([center]));

    expect(paintCountOfSix).toBe(paintCountOfOne);
  });

  // Les méthodes du canvas qui peignent une image, dans l'ordre, sans leurs arguments ni leur place : le battement de la
  // plaque ne compte pas.
  const paintMethodsOf = (scene: Scene) => pictureOfFrame(scene, document.createElement("canvas")).map((mark) => JSON.parse(mark)[0]);

  test("looks another way once it has bloomed", () => {
    const warning = sceneWithPatches([center], { ticksLeft: freshPatchTicks });

    const paintMethods = paintMethodsOf(sceneWithPatches([center]));

    expect(paintMethods).not.toEqual(paintMethodsOf(warning));
  });

  test("is painted again when it blooms", () => {
    const warning = sceneWithPatches([center], { ticksLeft: freshPatchTicks });
    const sceneWithoutPatch = sceneWithPatches([]);

    const paintCountWithPatch = countPaints(warning, sceneWithPatches([center]));
    const paintCountWithoutPatch = countPaints(sceneWithoutPatch, sceneWithoutPatch);

    expect(paintCountWithPatch - paintCountWithoutPatch).toBe(2);
  });

  test("fades as its time runs out", () => {
    const fresh = pasteOpacitiesOf(sceneWithPatches([center]));
    const ending = pasteOpacitiesOf(sceneWithPatches([center], { ticksLeft: 3 }));

    expect(Math.min(...ending)).toBeLessThan(Math.min(...fresh) / 2);
  });
});

describe("the mark of the spores Bintje breathes", () => {
  const sceneWithExposure = (sporeExposure: SporeExposure | null): Scene => {
    const game = gameWithPlayerAt(center);

    return { ...sceneWithoutShot, game: { ...game, tick: 1, player: { ...game.player, sporeExposure } } };
  };
  const inSporesFor = (ticksInside: number): Scene => sceneWithExposure({ ticksInside, ticksOutside: 0 });
  // Le nombre de formes peintes : la couleur n'y compte pas.
  const shapeCountOf = (scene: Scene): number => pictureOfFrame(scene, document.createElement("canvas")).length;

  test("gains a shape for each second she stays inside", () => {
    const scenes = [sceneWithExposure(null), inSporesFor(1), inSporesFor(TICKS_PER_SECOND + 1), inSporesFor(2 * TICKS_PER_SECOND + 1)];

    const [shapesOutside, shapesInFirstSecond, shapesInSecondSecond, shapesInThirdSecond] = scenes.map(shapeCountOf);

    expect(shapesInFirstSecond).toBeGreaterThan(shapesOutside);
    expect(shapesInSecondSecond).toBeGreaterThan(shapesInFirstSecond);
    expect(shapesInThirdSecond).toBeGreaterThan(shapesInSecondSecond);
  });

  test("is gone once she has stepped out", () => {
    const steppedOut = sceneWithExposure({ ticksInside: 2 * TICKS_PER_SECOND, ticksOutside: 1 });

    const shapeCount = shapeCountOf(steppedOut);

    expect(shapeCount).toBe(shapeCountOf(sceneWithExposure(null)));
  });

  test("is gone once the game is over", () => {
    const inSpores = inSporesFor(1);
    const unexposed = sceneWithExposure(null);

    const shapeCount = shapeCountOf({ ...inSpores, game: { ...inSpores.game, isOver: true } });

    expect(shapeCount).toBe(shapeCountOf({ ...unexposed, game: { ...unexposed.game, isOver: true } }));
  });
});

// Des feux en file à l'ouest de la mascotte, assez près pour être tous à l'écran.
const sceneWithFlames = (count: number, { ticksLeft = FIRE_TRAIL.burnTicks } = {}): Scene => {
  const trailFlames = Array.from({ length: count }, (_, index) => ({ id: index + 1, position: { x: center.x - 20 * index, y: center.y }, ticksLeft }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, trailFlames } };
};

describe("a trail of fire", () => {
  // La marque au sol et les deux images entre lesquelles la flamme vacille.
  test("costs no more than three paints, however long it is", () => {
    const withTrail = sceneWithFlames(12);
    const withoutTrail = sceneWithFlames(0);
    const paintedFrames = [0, 8, 16, 900];

    const paintCountWithTrail = countPaints(...paintedFrames.map((frame) => ({ ...withTrail, frame })));
    const paintCountWithoutTrail = countPaints(...paintedFrames.map((frame) => ({ ...withoutTrail, frame })));

    expect(paintCountWithTrail - paintCountWithoutTrail).toBe(3);
  });

  test("flickers: its flame changes picture from one moment to the next", () => {
    const withFlame = sceneWithFlames(1);
    const withoutFlame = sceneWithFlames(0);
    const extraPaintsOfLaterFrame = (scene: Scene) => countPaints(scene, { ...scene, frame: 8 }) - countPaints(scene);

    const flickerPaintCount = extraPaintsOfLaterFrame(withFlame) - extraPaintsOfLaterFrame(withoutFlame);

    expect(flickerPaintCount).toBe(1);
  });

  test("fades as its time runs out", () => {
    const fresh = pasteOpacitiesOf(sceneWithFlames(1));
    const ending = pasteOpacitiesOf(sceneWithFlames(1, { ticksLeft: 3 }));

    expect(Math.min(...ending)).toBeLessThan(Math.min(...fresh) / 2);
  });
});

// Un ail à droite de la mascotte, et des carottes à ces endroits, toutes à l'écran.
const sceneWithGarlicAndCarrotsAt = (positions: Point[]): Scene => {
  const garlic = createEnemy({ id: 1, kind: "garlic", position: { x: center.x + 300, y: center.y } });
  const carrots = positions.map((position, index) => createEnemy({ id: index + 2, kind: "carrot", position }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, enemies: [garlic, ...carrots] } };
};

describe("a garlic and its reach", () => {
  const nearGarlic = { x: center.x + 200, y: center.y };
  const farFromGarlic = { x: center.x + 20, y: center.y };

  // L'image de l'ail et celle de sa portée.
  test("are each painted once, then pasted on the next frames", () => {
    const scene = sceneWithGarlicAndCarrotsAt([]);
    const withoutGarlic: Scene = { ...scene, game: { ...scene.game, enemies: [] } };

    const paintCountWithGarlic = countPaints(scene, { ...scene, frame: 900 });
    const paintCountWithoutGarlic = countPaints(withoutGarlic, { ...withoutGarlic, frame: 900 });

    expect(paintCountWithGarlic - paintCountWithoutGarlic).toBe(2);
  });

  test("put a mark on a vegetable it speeds up", () => {
    const paintCountNear = countPaints(sceneWithGarlicAndCarrotsAt([nearGarlic]));
    const paintCountFar = countPaints(sceneWithGarlicAndCarrotsAt([farFromGarlic]));

    expect(paintCountNear - paintCountFar).toBe(1);
  });

  test("do not have a vegetable painted again when it gets its mark", () => {
    const sceneWithCarrotFar = sceneWithGarlicAndCarrotsAt([farFromGarlic]);

    const paintCountGettingMark = countPaints(sceneWithCarrotFar, sceneWithGarlicAndCarrotsAt([nearGarlic]));
    const paintCountWithoutMark = countPaints(sceneWithCarrotFar, sceneWithCarrotFar);

    expect(paintCountGettingMark - paintCountWithoutMark).toBe(1);
  });

  test("share one picture of the mark between all the vegetables", () => {
    const sixPositionsNearGarlic = [0, 1, 2, 3, 4, 5].map((index) => ({ x: nearGarlic.x, y: nearGarlic.y + 20 * index }));
    const sixPositionsFarFromGarlic = [0, 1, 2, 3, 4, 5].map((index) => ({ x: farFromGarlic.x, y: farFromGarlic.y + 20 * index }));

    const paintCountNear = countPaints(sceneWithGarlicAndCarrotsAt(sixPositionsNearGarlic));
    const paintCountFar = countPaints(sceneWithGarlicAndCarrotsAt(sixPositionsFarFromGarlic));

    expect(paintCountNear - paintCountFar).toBe(1);
  });
});

// Le nombre de tracés que le viseur ajoute à l'image pendant que le tir automatique est allumé.
const crosshairMarkCountIn = (scene: Scene) => {
  const pictureWith = (showsCrosshair: boolean) => {
    const canvas = document.createElement("canvas");
    const { ctx } = canvases.contextOf(canvas);
    drawScene(ctx, scene, { backdrop: document.createElement("canvas"), cursor: center, isAutoShootingOn: true, showsCrosshair, spriteCache: createSpriteCache(1) });

    return canvases.contextOf(canvas).picture();
  };

  return pictureWith(true).length - pictureWith(false).length;
};

describe("the mark of the automatic shooting", () => {
  test("is drawn on a vegetable 600 from Bintje", () => {
    const scene = sceneWithEnemyAt({ x: 1100, y: 500 });

    const crosshairMarkCount = crosshairMarkCountIn(scene);

    expect(crosshairMarkCount).toBeGreaterThan(0);
  });

  test("is not drawn when the nearest vegetable is farther than 600", () => {
    const scene = sceneWithEnemyAt({ x: 1101, y: 500 });

    const crosshairMarkCount = crosshairMarkCountIn(scene);

    expect(crosshairMarkCount).toBe(0);
  });
});

const sceneWithTartarePuddles = (positions: Point[], { ticksLeft = UPGRADES.tartare.puddleTicks, enemies = [] as Enemy[] } = {}): Scene => {
  const tartarePuddles = positions.map((position, index) => ({ id: index + 100, position, ticksLeft }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, enemies, tartarePuddles } };
};

describe("a tartare puddle", () => {
  test("is drawn as far as it slows the vegetables", () => {
    const [puddlePicture] = picturesOf(sceneWithTartarePuddles([center]), "tartare puddle");

    expect(puddlePicture.drawing.box.right).toBeGreaterThanOrEqual(drawnHalfWidthOf(UPGRADES.tartare.radius));
    expect(puddlePicture.drawing.box.right).toBeLessThan(drawnHalfWidthOf(UPGRADES.tartare.radius) + MAX_MARGIN_AROUND_PATCH);
  });

  test("lies under the vegetable that walks in it", () => {
    const carrot = createEnemy({ id: 1, kind: "carrot", position: center });

    const keys = picturesOf(sceneWithTartarePuddles([center], { enemies: [carrot] }), "").map(({ drawing }) => drawing.key);

    const puddleRank = keys.findIndex((key) => key.startsWith("tartare puddle"));

    expect(puddleRank).toBeGreaterThanOrEqual(0);
    expect(puddleRank).toBeLessThan(keys.findIndex((key) => key.startsWith("carrot")));
  });

  test("costs one paint, however many puddles there are", () => {
    const fortyPositions = Array.from({ length: 40 }, (_, index) => ({ x: center.x + 5 * index, y: center.y }));

    const paintCountOfForty = countPaints(sceneWithTartarePuddles(fortyPositions), sceneWithTartarePuddles(fortyPositions));
    const paintCountOfNone = countPaints(sceneWithTartarePuddles([]), sceneWithTartarePuddles([]));

    expect(paintCountOfForty - paintCountOfNone).toBe(1);
  });

  test("fades as its time runs out", () => {
    const newPuddleOpacities = pasteOpacitiesOf(sceneWithTartarePuddles([center]));
    const endingPuddleOpacities = pasteOpacitiesOf(sceneWithTartarePuddles([center], { ticksLeft: 3 }));

    expect(Math.min(...endingPuddleOpacities)).toBeLessThan(Math.min(...newPuddleOpacities) / 2);
  });
});

// Des feux du pili-pili en file à l'ouest de la mascotte, assez près pour être tous à l'écran.
const sceneWithPiliPiliFlames = (count: number, { ticksLeft = UPGRADES.piliPili.burnTicks } = {}): Scene => {
  const piliPiliFlames = Array.from({ length: count }, (_, index) => ({ id: index + 1, position: { x: center.x - 20 * index, y: center.y }, ticksLeft }));

  return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, piliPiliFlames } };
};

describe("the trail of fire of the pili-pili", () => {
  test("shares no fill colour with the chili's", () => {
    const coloursOf = (scene: Scene, keyStart: string) =>
      picturesOf(scene, keyStart).flatMap(({ drawing }) => fillColorsPaintedBy(drawing.paint));

    const piliPiliScorchColours = coloursOf(sceneWithPiliPiliFlames(1), "pili-pili scorch");
    const piliPiliFlameColours = coloursOf(sceneWithPiliPiliFlames(1), "pili-pili flame");
    const chiliColours = [...coloursOf(sceneWithFlames(1), "trail scorch"), ...coloursOf(sceneWithFlames(1), "flame")];

    const piliPiliColours = [...piliPiliScorchColours, ...piliPiliFlameColours];

    // Chacun des deux dessins est vérifié : la marque au sol, bleue, ne suffit pas à dire que les flammes le sont.
    expect(piliPiliScorchColours).not.toEqual([]);
    expect(piliPiliFlameColours).not.toEqual([]);
    expect(chiliColours).not.toEqual([]);
    expect(piliPiliColours.filter((colour) => chiliColours.includes(colour))).toEqual([]);
  });

  test("is drawn as wide as it burns the vegetables", () => {
    const [scorchPicture] = picturesOf(sceneWithPiliPiliFlames(1), "pili-pili scorch");

    expect(scorchPicture.drawing.box.right).toBeGreaterThanOrEqual(drawnHalfWidthOf(UPGRADES.piliPili.radius));
    expect(scorchPicture.drawing.box.right).toBeLessThan(drawnHalfWidthOf(UPGRADES.piliPili.radius) + MAX_MARGIN_AROUND_PATCH);
  });

  // La marque au sol et les deux images entre lesquelles la flamme vacille.
  test("costs no more than three paints, however long it is", () => {
    const withTrail = sceneWithPiliPiliFlames(23);
    const withoutTrail = sceneWithPiliPiliFlames(0);
    const paintedFrames = [0, 8, 16, 900];

    const paintCountWithTrail = countPaints(...paintedFrames.map((frame) => ({ ...withTrail, frame })));
    const paintCountWithoutTrail = countPaints(...paintedFrames.map((frame) => ({ ...withoutTrail, frame })));

    expect(paintCountWithTrail - paintCountWithoutTrail).toBe(3);
  });

  test("fades as its time runs out", () => {
    const fresh = pasteOpacitiesOf(sceneWithPiliPiliFlames(1));
    const ending = pasteOpacitiesOf(sceneWithPiliPiliFlames(1, { ticksLeft: 3 }));

    expect(Math.min(...ending)).toBeLessThan(Math.min(...fresh) / 2);
  });
});

const paleWoodFillCount = (scene: Scene) => fillColorsOf(scene).filter((color) => color === PALETTE.paleWood).length;

describe("a fork of the Pic à frites in flight", () => {
  const fork = { ...flyingShot, kind: "fryFork" as const, piercedEnemyIds: [] };
  const sceneWithAFork: Scene = { ...createScene(1), game: { ...gameWithPlayerAt(center), shots: [fork] } };

  test("is a fork of pale wood", () => {
    const paleWoodFills = paleWoodFillCount(sceneWithAFork);

    expect(paleWoodFills).toBeGreaterThan(paleWoodFillCount(sceneWithoutShot));
  });

  test("is drawn unlike a squirt of ketchup", () => {
    const pictureWithFork = pictureAfter(sceneWithAFork);

    expect(pictureWithFork).not.toEqual(pictureAfter(sceneWithAShot));
    expect(pictureWithFork).not.toEqual(pictureAfter(sceneWithoutShot));
  });
});

describe("Bintje with the Pic à frites", () => {
  const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt(center), "picAFrites");

  test("holds a fork", () => {
    const paleWoodFills = paleWoodFillCount({ ...sceneWithoutShot, game: gameWithPicAFrites });

    expect(paleWoodFills).toBeGreaterThan(paleWoodFillCount(sceneWithoutShot));
  });

  test("holds no pot of ketchup", () => {
    const ketchupFills = ketchupFillCount({ ...sceneWithoutShot, game: gameWithPicAFrites });

    expect(ketchupFills).toBeLessThan(ketchupFillCount(sceneWithoutShot));
  });

  test("reaches behind her back with an empty hand at the start of a reload", () => {
    const startOfReload = sceneWithReloadTicksLeft(KETCHUP.reloadTicks - 1, gameWithPicAFrites);

    const paleWoodFills = paleWoodFillCount(startOfReload);

    expect(paleWoodFills).toBe(paleWoodFillCount(sceneWithoutShot));
  });

  test("comes back with a fork at the end of a reload", () => {
    const endOfReload = sceneWithReloadTicksLeft(1, gameWithPicAFrites);

    const paleWoodFills = paleWoodFillCount(endOfReload);

    expect(paleWoodFills).toBeGreaterThan(paleWoodFillCount(sceneWithoutShot));
  });
});

describe("the Fricadelle", () => {
  const withFricadelle = gameWithWeapon(gameWithPlayerAt(center), "fricadelle");
  const flyingFricadelleAt = (position: Point) => ({ ...flyingShot, kind: "fricadelle" as const, position, reachLeft: 100, isReturning: false, piercedEnemyIds: [] });
  const meatFillCount = (scene: Scene) => fillColorsOf(scene).filter((color) => color === PALETTE.meat).length;

  test("is drawn in flight", () => {
    // Sans l'arme en main, seul le tir en vol peut montrer une fricadelle.
    const sceneWithAFricadelle = { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), shots: [flyingFricadelleAt(flyingShot.position)] } };

    const meatFills = meatFillCount(sceneWithAFricadelle);

    expect(meatFills).toBeGreaterThan(meatFillCount(sceneWithoutShot));
  });

  test("is in Bintje's hand when it does not fly", () => {
    const meatFillsWithFricadelleInHand = meatFillCount({ ...sceneWithoutShot, game: withFricadelle });
    const meatFillsWithKetchupPot = meatFillCount(sceneWithoutShot);

    expect(meatFillsWithFricadelleInHand).toBeGreaterThan(meatFillsWithKetchupPot);
  });

  test("leaves her hand empty while it flies", () => {
    // Encore contre elle, la fricadelle lancée n'est pas dessinée : seule sa main pourrait en montrer une.
    const justThrown = { ...withFricadelle, shots: [flyingFricadelleAt({ x: center.x + 20, y: center.y })] };

    const meatFills = meatFillCount({ ...sceneWithoutShot, game: justThrown });

    expect(meatFills).toBe(0);
  });

  test("takes the place of the pot in her hand", () => {
    const ketchupFillsWithFricadelleInHand = ketchupFillCount({ ...sceneWithoutShot, game: withFricadelle });

    expect(ketchupFillsWithFricadelleInHand).toBeLessThan(ketchupFillCount(sceneWithoutShot));
  });
});

describe("the effects of the weapons' own upgrades", () => {
  test("a burst of the Fricadelle spéciale is drawn", () => {
    const burst = { type: "sauceBurst" as const, position: { x: 700, y: 500 }, radius: 70, age: 5 };

    const picture = pictureAfter({ ...sceneWithoutShot, effects: [burst] });

    expect(picture).not.toEqual(pictureAfter(sceneWithoutShot));
  });

  test("the push of a vegetable is drawn", () => {
    const pushStreaks = { type: "pushStreaks" as const, positionBeforePush: { x: 660, y: 500 }, position: { x: 700, y: 500 }, age: 5 };

    const picture = pictureAfter({ ...sceneWithoutShot, effects: [pushStreaks] });

    expect(picture).not.toEqual(pictureAfter(sceneWithoutShot));
  });
});

describe("a drop about to vanish", () => {
  const sceneWithDrop = (kind: DropKind, ticksLeft: number): Scene => {
    const drop = { id: 1, kind, position: { x: center.x + 200, y: center.y }, ticksLeft };

    return { ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1, drops: [drop] } };
  };

  // Pour chacun des 60 ticks qui finissent à `lowestTicksLeft`, si l'objet est dessiné.
  const dropShownDuringTheSecondDownTo = (kind: DropKind, lowestTicksLeft: number): boolean[] => {
    const backdrop = document.createElement("canvas");
    const markCountWithoutDrop = pictureOfFrame({ ...sceneWithoutShot, game: { ...gameWithPlayerAt(center), tick: 1 } }, backdrop).length;

    return Array.from({ length: TICKS_PER_SECOND }, (_, index) => pictureOfFrame(sceneWithDrop(kind, lowestTicksLeft + index), backdrop).length > markCountWithoutDrop);
  };

  test.each(["fries", "burger", "mayo", "samurai"] as const)("%s blinks during its last 5 s", (kind) => {
    const dropShownAtEachTick = dropShownDuringTheSecondDownTo(kind, DROPS.blinkingTicks - TICKS_PER_SECOND);

    expect(dropShownAtEachTick).toContain(true);
    expect(dropShownAtEachTick).toContain(false);
  });

  test.each(["fries", "burger", "mayo", "samurai"] as const)("%s is drawn at every moment before its last 5 s", (kind) => {
    const dropShownAtEachTick = dropShownDuringTheSecondDownTo(kind, DROPS.blinkingTicks);

    expect(dropShownAtEachTick).not.toContain(false);
  });
});
