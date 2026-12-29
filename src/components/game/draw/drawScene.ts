import { EnemyKind, lostLayersOf, MAP, Point } from "../../../game";
import { distanceBetween } from "../../../game/geometry";
import { offScreenArrows } from "../arrows";
import { BACKDROP_AREA, cameraOrigin, drawingPointAt, SHAKE_REACH } from "../camera";
import { SHOT_HEIGHT, toView, VIEW } from "../projection";
import { Effect, EFFECT_TICKS, enemyFace, isAboutToBurst, mascotFace, nearestEnemyPosition, Scene, SHOOTING_TICKS } from "../scene";
import { drawArrow } from "./arrowBadge";
import { drawCrosshair, drawDash, drawDrop, drawEffect, drawEnemyShot, drawKetchupShot, drawMayoPuddle, drawStain, drawThrownBurger } from "./effects";
import { drawMascot } from "./mascot";
import { Ctx, drawShape, ellipse, noise, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { drawBackdrop, drawLiveDecor, drawProp } from "./scenery";
import { drawKeptVegetable } from "./vegetables";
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
const ARROW_HEIGHT = 138;
const SHOT_HIDDEN_DISTANCE = 45;
// La place la plus grande que prend un dessin autour de son point au sol : celle du boss.
const DRAWING_REACH = { halfWidth: 150, top: -250, bottom: 80 };
// Le décor est bien plus grand que l'écran : sa mémoire est bornée sur les écrans denses.
const HIGHEST_BACKDROP_PIXEL_RATIO = 1.5;

/** Le décor fixe, à dessiner une fois avec la même densité de pixels que la scène. */
export const createBackdrop = (pixelRatio: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  const backdropRatio = Math.min(pixelRatio, HIGHEST_BACKDROP_PIXEL_RATIO);
  canvas.width = BACKDROP_AREA.width * backdropRatio;
  canvas.height = BACKDROP_AREA.height * backdropRatio;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const paint = () => {
      ctx.scale(backdropRatio, backdropRatio);
      ctx.translate(-BACKDROP_AREA.x, -BACKDROP_AREA.y);
      drawBackdrop(ctx);
    };
    paint();
    // Quand le navigateur perd le dessin (processus graphique relancé), il rend le canvas vide et remis à zéro.
    canvas.addEventListener("contextrestored", paint);
  }

  return canvas;
};

export const drawScene = (ctx: Ctx, scene: Scene, { backdrop, cursor, isAutoShootingOn, showsCrosshair, spriteCache }: FrameView) => {
  const { game, frame } = scene;

  const origin = cameraOrigin(scene.camera);
  // Ce qui est hors de l'écran n'est pas dessiné.
  const isOnScreen = ({ position }: { position: Point }) => isPointOnScreen(position, origin);
  const enemiesOnScreen = game.enemies.filter(isOnScreen);
  const target = isAutoShootingOn ? nearestEnemyPosition(game) : null;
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
      if (game.boostTicks.mayo > 0) {
        enemiesOnScreen.forEach((enemy) => drawMayoPuddle(ctx, enemy, frame));
      }
      // La ligne d'une charge peut entrer à l'écran alors que le légume n'y est pas.
      game.enemies.forEach((enemy) => drawDash(ctx, enemy, frame));
      // La poussière reste au sol, derrière la mascotte.
      scene.effects.filter(isOnFloor).forEach((effect) => drawEffect(ctx, effect, frame));
      drawPlayerRing(ctx, scene);
      spritesOf(ctx, scene, { aimedPoint, spriteCache, isOnScreen })
        .sort((one, other) => one.depth - other.depth)
        .forEach((sprite) => sprite.draw());
      // Un tir encore contre la mascotte est dans son pot : il lui cacherait le visage.
      game.shots
        .filter((shot) => distanceBetween(shot.position, game.player.position) > SHOT_HIDDEN_DISTANCE)
        .forEach((shot) => drawKetchupShot(ctx, shot, { frame, isSpicy: game.boostTicks.samurai > 0 }));
      game.enemyShots.forEach((shot) => drawEnemyShot(ctx, shot, frame));
      game.thrownBurgers.forEach((burger) => drawThrownBurger(ctx, burger, frame));
      scene.effects.filter((effect) => !isBanner(effect) && !isOnFloor(effect)).forEach((effect) => drawEffect(ctx, effect, frame));
      drawPlayerArrow(ctx, scene);
    },
  );

  if (game.tick > 0 && !game.isOver) {
    offScreenArrows(game, origin).forEach((arrow) => drawArrow(ctx, arrow, frame));
  }
  scene.effects.filter(isBanner).forEach((effect) => drawEffect(ctx, effect, frame));
  if (showsCrosshair && (!isAutoShootingOn || target)) {
    drawCrosshair(ctx, { x: aimedPoint.x - origin.x, y: aimedPoint.y - origin.y }, frame);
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
}

const spritesOf = (ctx: Ctx, scene: Scene, { aimedPoint, spriteCache, isOnScreen }: SpriteSetting): Sprite[] => {
  const { game, frame } = scene;
  const depthOf = ({ x, y }: Point) => x + y;

  const props = MAP.props.filter(isOnScreen).map((prop) => ({ depth: depthOf(prop.position), draw: () => drawProp(ctx, spriteCache, prop, frame) }));
  const drops = game.drops.filter(isOnScreen).map((drop) => ({ depth: depthOf(drop.position), draw: () => drawDrop(ctx, drop, frame) }));
  const enemies = game.enemies.filter(isOnScreen).map((enemy) => ({
    depth: depthOf(enemy.position),
    draw: () => {
      const look = scene.enemyLooks[enemy.id];
      drawKeptVegetable(ctx, spriteCache, enemy.kind, {
        ...toView(enemy.position),
        face: enemyFace(scene, enemy),
        facing: look?.facing ?? 1,
        isWalking: look?.isWalking ?? false,
        seed: enemy.id,
        isStuck: game.boostTicks.mayo > 0,
        isSwollen: isAboutToBurst(enemy),
        lostLayers: lostLayersOf(enemy),
        frame,
      });
    },
  }));
  const lurkers = game.tick > 0 ? [] : LURKERS.map(({ kind, position }, index) => ({
    depth: depthOf(position),
    draw: () => {
      const enemy = { id: index, kind, position, health: 1, maxHealth: 1, gunCooldownTicks: Number.MAX_SAFE_INTEGER, volleysFired: 0, hasCalledGuard: false, dash: null, jump: null };
      const facing = toView(position).x < toView(game.player.position).x ? 1 : -1;
      drawKeptVegetable(ctx, spriteCache, kind, { ...toView(position), face: enemyFace(scene, enemy), facing, isWalking: false, isStuck: false, isSwollen: false, lostLayers: 0, seed: index, frame });
    },
  }));
  // La partie finie, la mascotte tombée passe devant tout.
  const mascotDepth = game.isOver ? Number.POSITIVE_INFINITY : depthOf(game.player.position);
  const mascot = { depth: mascotDepth, draw: () => drawPlayer(ctx, scene, aimedPoint) };

  return [...props, ...drops, ...enemies, ...lurkers, mascot];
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
    recoil: Math.max(0, mascot.shootingTicks - (SHOOTING_TICKS - RECOIL_TICKS)) / RECOIL_TICKS,
    isFlickering: game.player.protectedTicks > 0 && !game.isOver,
    ticksSinceOver: mascot.ticksSinceOver,
  });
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
