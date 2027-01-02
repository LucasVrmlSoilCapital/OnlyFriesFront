import { ENEMIES, Enemy, EnemyKind, flownShare, isAirborne, hasPickle, isCrying, GameState, hasPot, heldWeapon, isFricadelleInHand, lostLayersOf, MAP, PlayerShot, Point, speedUpReceivedBy, PiliPiliFlame, TrailFlame } from "../../../game";
import { distanceBetween } from "../../../game/geometry";
import { offScreenArrows } from "../arrows";
import { BACKDROP_AREA, cameraOrigin, drawingPointAt, SHAKE_REACH } from "../camera";
import { SHOT_HEIGHT, toView, VIEW } from "../projection";
import { autoAimOf, Effect, EFFECT_TICKS, enemyFace, isAboutToBurst, isAboutToThrow, isJumping, mascotFace, Scene, SHOOTING_TICKS } from "../scene";
import { reloadProgressOf } from "../stats";
import { drawArrow } from "./arrowBadge";
import { drawFlame, drawPiliPiliFlame, drawPiliPiliScorch, drawTrailScorch } from "./fire";
import { drawCrosshair, drawDash, drawDrop, drawEffect, drawBigLeaf, drawEnemyShot, drawFlyingFricadelle, drawFlyingFryFork, drawJumpWarning, drawKetchupShot, drawMayoPuddle, drawStain, drawThrownBurger } from "./effects";
import { drawMascot, MascotPose } from "./mascot";
import { drawFlyingOnionCloud, drawOnionCloudOnPlayer } from "./onionCloud";
import { drawSpeedUpMark, drawSpeedUpReach } from "./speedUp";
import { drawSporeDamageLevel, drawSporePatch } from "./sporePatch";
import { drawTartarePuddle } from "./tartarePuddle";
import { Ctx, drawShape, ellipse, noise, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { backdropParts, drawLiveDecor, drawProp } from "./scenery";
import { drawKeptVegetable, drawVegetable, headHeightOf, VegetablePose } from "./vegetables";
import { SpriteCache } from "./spriteCache";

interface Sprite {
  /** Ce qui est plus bas à l'écran est devant : la somme des coordonnées de la carte. */
  depth: number;
  draw: () => void;
}

export interface FrameView {
  /** Le décor fixe, déjà dessiné. */
  backdrop: HTMLCanvasElement;
  cursor: Point;
  /** Le tir automatique vise à la place du curseur. */
  isAutoShootingOn?: boolean;
  showsCrosshair: boolean;
  /** Les dessins déjà tracés, gardés pour les images suivantes, à la densité du canvas. */
  spriteCache: SpriteCache;
}

// Avant la partie, trois légumes guettent la mascotte.
const LURKERS: { kind: EnemyKind; position: Point }[] = [
  { kind: "broccoli", position: { x: 680, y: 1020 } },
  { kind: "carrot", position: { x: 920, y: 1300 } },
  { kind: "corn", position: { x: 650, y: 750 } },
];

const RECOIL_TICKS = 6;
// La hauteur du saut au milieu du vol, en pixels.
const JUMP_HEIGHT = 240;
// Le temps que met le boss à se redresser après la retombée.
const RECOVERY_TICKS = 14;
const ARROW_HEIGHT = 138;
const SHOT_HIDDEN_DISTANCE = 45;
// La place la plus grande que prend un dessin autour de son point au sol : celle du boss.
const DRAWING_REACH = { halfWidth: 150, top: -250, bottom: 80 };
// Le décor est bien plus grand que l'écran : sa mémoire est bornée sur les écrans denses.
const HIGHEST_BACKDROP_PIXEL_RATIO = 1.5;

/** Un décor fixe encore vide, et les étapes qui le dessinent, à faire dans l'ordre. */
export const startBackdrop = (pixelRatio: number): { canvas: HTMLCanvasElement; steps: (() => void)[] } => {
  const canvas = document.createElement("canvas");
  const backdropRatio = Math.min(pixelRatio, HIGHEST_BACKDROP_PIXEL_RATIO);
  canvas.width = BACKDROP_AREA.width * backdropRatio;
  canvas.height = BACKDROP_AREA.height * backdropRatio;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { canvas, steps: [] };
  }

  const alignToBackdropArea = () => {
    ctx.scale(backdropRatio, backdropRatio);
    ctx.translate(-BACKDROP_AREA.x, -BACKDROP_AREA.y);
  };
  const steps = [alignToBackdropArea, ...backdropParts().map((drawPart) => () => drawPart(ctx))];
  // Quand le navigateur perd le dessin (processus graphique relancé), il rend le canvas vide et remis à zéro.
  canvas.addEventListener("contextrestored", () => steps.forEach((step) => step()));

  return { canvas, steps };
};

/** Le décor fixe, à dessiner une fois avec la même densité de pixels que la scène. */
export const createBackdrop = (pixelRatio: number): HTMLCanvasElement => {
  const { canvas, steps } = startBackdrop(pixelRatio);
  steps.forEach((step) => step());

  return canvas;
};

export const drawScene = (ctx: Ctx, scene: Scene, { backdrop, cursor, isAutoShootingOn, showsCrosshair, spriteCache }: FrameView) => {
  const { game, frame } = scene;
  spriteCache.startFrame();

  const origin = cameraOrigin(scene.camera);
  // Ce qui est hors de l'écran n'est pas dessiné.
  const isOnScreen = ({ position }: { position: Point }) => isPointOnScreen(position, origin);
  // Un légume en l'air peut se voir quand sa place au sol est hors de l'écran.
  const enemiesOnScreen = game.enemies.filter((enemy) => isAirborne(enemy) || isOnScreen(enemy));
  const flyingCloudsOnScreen = game.onionClouds.flatMap((cloud) => (cloud.phase === "flying" ? [cloud] : [])).filter(isOnScreen);
  const patchesOnScreen = game.sporePatches.filter(isOnScreen);
  const trailFlamesOnScreen = game.trailFlames.filter(isOnScreen);
  const piliPiliFlamesOnScreen = game.piliPiliFlames.filter(isOnScreen);
  const target = isAutoShootingOn ? autoAimOf(game).shootAt : null;
  // Le pot et le viseur suivent la cible du tir automatique, et le curseur sinon.
  const aimedPoint = target ? toView(target, SHOT_HEIGHT) : drawingPointAt(cursor, origin);

  // Le navigateur peut vider le canvas du décor : redessiner le décor ne suffit donc pas à effacer l'image précédente.
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  withTransform(
    ctx,
    () => {
      shake(ctx, scene);
      ctx.translate(-origin.x, -origin.y);
    },
    () => {
      ctx.drawImage(backdrop, BACKDROP_AREA.x, BACKDROP_AREA.y, BACKDROP_AREA.width, BACKDROP_AREA.height);
      drawLiveDecor(ctx, spriteCache, frame);
      scene.stains.filter(isOnScreen).forEach((stain) => drawStain(ctx, stain));
      game.tartarePuddles.filter(isOnScreen).forEach((puddle) => drawTartarePuddle(ctx, spriteCache, puddle));
      if (game.boostTicks.mayo > 0) {
        enemiesOnScreen.forEach((enemy) => drawMayoPuddle(ctx, spriteCache, enemy, frame));
      }
      // La portée d'un ail peut entrer à l'écran alors qu'il n'y est pas.
      game.enemies.forEach((enemy) => drawSpeedUpReach(ctx, spriteCache, enemy));
      patchesOnScreen.forEach((patch) => drawSporePatch(ctx, spriteCache, patch, frame));
      // Les marques au sol passent avant toutes les flammes : aucune n'en couvre une. Celles du piment, qui brûlent la
      // mascotte, passent sur celles du pili-pili.
      piliPiliFlamesOnScreen.forEach((flame) => drawPiliPiliScorch(ctx, spriteCache, flame));
      trailFlamesOnScreen.forEach((flame) => drawTrailScorch(ctx, spriteCache, flame));
      // La ligne d'une charge peut entrer à l'écran alors que le légume n'y est pas.
      game.enemies.forEach((enemy) => drawDash(ctx, enemy, frame));
      game.enemies.forEach((enemy) => drawJumpWarning(ctx, enemy, frame));
      // La poussière reste au sol, derrière la mascotte.
      scene.effects.filter(isOnFloor).forEach((effect) => drawEffect(ctx, effect, frame));
      drawPlayerRing(ctx, scene);
      spritesOf(ctx, scene, { aimedPoint, spriteCache, isOnScreen, enemiesOnScreen, trailFlamesOnScreen, piliPiliFlamesOnScreen })
        .sort((one, other) => one.depth - other.depth)
        .forEach((sprite) => sprite.draw());
      // Devant les personnages, pas devant les tirs : ceux des ennemis doivent se voir.
      drawOnionCloudOnPlayer(ctx, spriteCache, game.onionClouds, game.player, frame);
      // Un tir encore contre la mascotte est dans son pot : il lui cacherait le visage.
      game.shots
        .filter((shot) => distanceBetween(shot.position, game.player.position) > SHOT_HIDDEN_DISTANCE)
        .forEach((shot) => drawPlayerShot(ctx, shot, { frame, isSpicy: game.boostTicks.samurai > 0 }));
      game.enemyShots.forEach((shot) => drawEnemyShot(ctx, spriteCache, shot, frame));
      game.bigLeaves.forEach((leaf) => drawBigLeaf(ctx, leaf, frame));
      game.thrownBurgers.forEach((burger) => drawThrownBurger(ctx, burger, frame));
      flyingCloudsOnScreen.forEach((cloud) => drawFlyingOnionCloud(ctx, spriteCache, cloud, { target: game.player.position, frame }));
      scene.effects.filter((effect) => !isBanner(effect) && !isOnFloor(effect)).forEach((effect) => drawEffect(ctx, effect, frame));
      drawPlayerArrow(ctx, scene);
      if (!game.isOver) {
        drawSporeDamageLevel(ctx, game.player);
      }
    },
  );

  if (game.tick > 0 && !game.isOver) {
    offScreenArrows(game, origin).forEach((arrow) => drawArrow(ctx, spriteCache, arrow, frame));
  }
  scene.effects.filter(isBanner).forEach((effect) => drawEffect(ctx, effect, frame));
  if (showsCrosshair && (!isAutoShootingOn || target)) {
    drawCrosshair(ctx, { x: aimedPoint.x - origin.x, y: aimedPoint.y - origin.y }, frame);
  }
};

const drawPlayerShot = (ctx: Ctx, shot: PlayerShot, { frame, isSpicy }: { frame: number; isSpicy: boolean }) => {
  switch (shot.kind) {
    case "ketchup":
      return drawKetchupShot(ctx, shot, { frame, isSpicy });
    case "fryFork":
      return drawFlyingFryFork(ctx, shot);
    case "fricadelle":
      return drawFlyingFricadelle(ctx, shot, frame);
  }
};

const isPointOnScreen = (position: Point, origin: Point): boolean => {
  const { x, y } = toView(position);
  const { halfWidth, top, bottom } = DRAWING_REACH;

  return (
    x + halfWidth > origin.x - SHAKE_REACH &&
    x - halfWidth < origin.x + VIEW.width + SHAKE_REACH &&
    y + bottom > origin.y - SHAKE_REACH &&
    y + top < origin.y + VIEW.height + SHAKE_REACH
  );
};

const isOnFloor = ({ type }: Effect): boolean => type === "dust";

// Les bannières ne tremblent pas avec la place.
const isBanner = ({ type }: Effect): boolean => type === "wave" || type === "boss";

const shake = (ctx: Ctx, { effects, frame }: Scene) => {
  const strongest = Math.max(
    0,
    ...effects.map((effect) => (effect.type === "shake" ? 1 - effect.age / EFFECT_TICKS.shake : 0)),
  );
  ctx.translate((noise(frame, 1) - 0.5) * 2 * SHAKE_REACH * strongest, (noise(frame, 2) - 0.5) * 2 * SHAKE_REACH * strongest);
};

interface SpriteSetting {
  aimedPoint: Point;
  spriteCache: SpriteCache;
  isOnScreen: (thing: { position: Point }) => boolean;
  enemiesOnScreen: Enemy[];
  trailFlamesOnScreen: TrailFlame[];
  piliPiliFlamesOnScreen: PiliPiliFlame[];
}

const spritesOf = (ctx: Ctx, scene: Scene, { aimedPoint, spriteCache, isOnScreen, enemiesOnScreen, trailFlamesOnScreen, piliPiliFlamesOnScreen }: SpriteSetting): Sprite[] => {
  const { game, frame } = scene;
  const depthOf = ({ x, y }: Point) => x + y;

  const props = MAP.props.filter(isOnScreen).map((prop) => ({ depth: depthOf(prop.position), draw: () => drawProp(ctx, spriteCache, prop, frame) }));
  const drops = game.drops.filter(isOnScreen).map((drop) => ({ depth: depthOf(drop.position), draw: () => drawDrop(ctx, drop, frame) }));
  const enemies = enemiesOnScreen.map((enemy) => ({
    depth: depthOf(enemy.position),
    draw: () => drawEnemy(ctx, scene, enemy, spriteCache),
  }));
  // Les flammes se rangent parmi les personnages : la mascotte qui s'y tient en a devant elle.
  const flames = trailFlamesOnScreen.map((flame) => ({ depth: depthOf(flame.position), draw: () => drawFlame(ctx, spriteCache, flame, frame) }));
  const piliPiliFlames = piliPiliFlamesOnScreen.map((flame) => ({ depth: depthOf(flame.position), draw: () => drawPiliPiliFlame(ctx, spriteCache, flame, frame) }));
  const lurkers = game.tick > 0 ? [] : LURKERS.map(({ kind, position }, index) => ({
    depth: depthOf(position),
    draw: () => {
      const enemy = { id: index, kind, position, health: 1, maxHealth: 1, gunCooldownTicks: Number.MAX_SAFE_INTEGER, salvosFired: 0, volleysLeft: 0, hasCalledGuard: false, dash: null, jump: null, hasReleasedCloud: false, burnCooldownTicks: 0 };
      const facing = toView(position).x < toView(game.player.position).x ? 1 : -1;
      drawKeptVegetable(ctx, spriteCache, kind, { ...toView(position), face: enemyFace(scene, enemy), facing, isWalking: false, isStuck: false, isSwollen: false, lostLayers: 0, isThrowing: false, seed: index, frame });
    },
  }));
  // La partie finie, la mascotte tombée passe devant tout.
  const mascotDepth = game.isOver ? Number.POSITIVE_INFINITY : depthOf(game.player.position);
  const mascot = { depth: mascotDepth, draw: () => drawPlayer(ctx, scene, aimedPoint) };

  return [...props, ...drops, ...enemies, ...flames, ...piliPiliFlames, ...lurkers, mascot];
};

const drawEnemy = (ctx: Ctx, scene: Scene, enemy: Enemy, spriteCache: SpriteCache) => {
  const { game, frame } = scene;
  const look = scene.enemyLooks[enemy.id];
  const pose: VegetablePose = {
    ...toView(enemy.position),
    face: enemyFace(scene, enemy),
    facing: look?.facing ?? 1,
    isWalking: look?.isWalking ?? false,
    seed: enemy.id,
    isStuck: game.boostTicks.mayo > 0,
    isSwollen: isAboutToBurst(enemy),
    lostLayers: lostLayersOf(enemy),
    isThrowing: !game.isOver && isAboutToThrow(enemy, game.player.position),
    frame,
  };

  // Un saut déforme le dessin à chaque image : ce dessin ne se garde pas.
  if (isJumping(enemy) || isRecovering(enemy)) {
    drawVegetable(ctx, enemy.kind, { ...pose, ...jumpShapeOf(enemy) });
    return;
  }

  drawKeptVegetable(ctx, spriteCache, enemy.kind, pose);
  // La marque est une image à part : elle ne multiplie pas les images gardées des légumes.
  if (speedUpReceivedBy(enemy, game.enemies) !== null) {
    const { x, y } = pose;
    drawSpeedUpMark(ctx, spriteCache, { x, y: y - headHeightOf(enemy.kind) }, pose);
  }
};

const isRecovering = ({ kind, jump }: Enemy): boolean => {
  const { power } = ENEMIES[kind];

  return power?.type === "jump" && jump?.phase === "resting" && jump.ticksLeft > power.restTicks - RECOVERY_TICKS;
};

// Le boss s'écrase pour prendre son élan, monte et redescend en cloche, puis se redresse.
const jumpShapeOf = ({ kind, jump }: Enemy): { lift: number; squash: number } => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "jump" || jump === null) {
    return { lift: 0, squash: 0 };
  }

  switch (jump.phase) {
    case "crouching":
      return { lift: 0, squash: 1 - jump.ticksLeft / power.crouchTicks };
    case "airborne": {
      const flown = flownShare(jump, power);
      return { lift: 4 * JUMP_HEIGHT * flown * (1 - flown), squash: 0 };
    }
    case "landing":
      return { lift: 0, squash: 1 };
    case "resting":
      return { lift: 0, squash: Math.max(0, (jump.ticksLeft - power.restTicks + RECOVERY_TICKS) / RECOVERY_TICKS) };
  }
};

const drawPlayer = (ctx: Ctx, scene: Scene, aimedPoint: Point) => {
  const { game, frame, mascot } = scene;
  const position = toView(game.player.position);

  drawMascot(ctx, {
    ...position,
    frame,
    face: mascotFace(scene),
    facing: mascot.facing,
    isWalking: mascot.isWalking,
    runningToward: mascot.runningToward,
    aimAngle: Math.atan2(aimedPoint.y - (position.y - SHOT_HEIGHT), aimedPoint.x - position.x),
    isOnSamurai: game.boostTicks.samurai > 0 && !game.isOver,
    isCrying: isCrying(game),
    hasPickle: hasPickle(game),
    recoil: Math.max(0, mascot.shootingTicks - (SHOOTING_TICKS - RECOIL_TICKS)) / RECOIL_TICKS,
    isFlickering: game.player.protectedTicks > 0 && !game.isOver,
    reloadProgress: reloadProgressOf(game),
    shootingHand: shootingHandOf(game),
    ticksSinceOver: mascot.ticksSinceOver,
  });
};

const shootingHandOf = (game: GameState): MascotPose["shootingHand"] => {
  if (hasPot(game.upgrades)) {
    return heldWeapon(game.upgrades) === "picAFrites" ? "fryFork" : "ketchupPot";
  }

  return isFricadelleInHand(game) ? "fricadelle" : "empty";
};

// Un anneau au sol et une flèche au-dessus de la tête : la mascotte se retrouve dans la mêlée.
const drawPlayerRing = (ctx: Ctx, { game, frame }: Scene) => {
  if (game.isOver) {
    return;
  }

  const { x, y } = toView(game.player.position);
  const width = 34 + Math.sin(frame * 0.12) * 2;
  strokeShape(ctx, ellipse(x, y, width, width / 2), 7, PALETTE.ketchup);
  strokeShape(ctx, ellipse(x, y, width, width / 2), 2.5, PALETTE.paper);
};

const drawPlayerArrow = (ctx: Ctx, { game, frame }: Scene) => {
  if (game.isOver || game.tick === 0) {
    return;
  }

  const { x, y } = toView(game.player.position, ARROW_HEIGHT + Math.abs(Math.sin(frame * 0.09)) * 8);
  drawShape(ctx, polygon([{ x: x - 11, y: y - 14 }, { x: x + 11, y: y - 14 }, { x, y }]), PALETTE.ketchup, 2.5);
};
