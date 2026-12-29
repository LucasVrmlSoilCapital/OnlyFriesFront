import { EnemyKind, MAP, Point } from "../../../game";
import { distanceBetween } from "../../../game/geometry";
import { SHOT_HEIGHT, toView, VIEW } from "../projection";
import { Effect, EFFECT_TICKS, enemyFace, mascotFace, Scene, SHOOTING_TICKS } from "../scene";
import { drawCrosshair, drawDrop, drawEffect, drawEnemyShot, drawKetchupShot, drawMayoPuddle, drawStain, drawThrownBurger } from "./effects";
import { drawMascot } from "./mascot";
import { Ctx, drawShape, ellipse, noise, PALETTE, polygon, strokeShape, withTransform } from "./pen";
import { drawBackdrop, drawLiveDecor, drawProp } from "./scenery";
import { drawVegetable } from "./vegetables";

interface Sprite {
  /** Ce qui est plus bas à l'écran est devant : la somme des coordonnées de la carte. */
  depth: number;
  draw: () => void;
}

interface FrameView {
  /** Le décor fixe, déjà dessiné. */
  backdrop: HTMLCanvasElement;
  cursor: Point;
  showsCrosshair: boolean;
}

// Avant la partie, trois légumes guettent la mascotte.
const LURKERS: { kind: EnemyKind; position: Point }[] = [
  { kind: "broccoli", position: { x: 180, y: 520 } },
  { kind: "carrot", position: { x: 420, y: 800 } },
  { kind: "corn", position: { x: 150, y: 250 } },
];

const SHAKE_REACH = 9;
const RECOIL_TICKS = 6;
const ARROW_HEIGHT = 138;
const SHOT_HIDDEN_DISTANCE = 45;

/** Le décor fixe, à dessiner une fois avec la même densité de pixels que la scène. */
export const createBackdrop = (pixelRatio: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = VIEW.width * pixelRatio;
  canvas.height = VIEW.height * pixelRatio;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const paint = () => {
      ctx.scale(pixelRatio, pixelRatio);
      drawBackdrop(ctx);
    };
    paint();
    // Quand le navigateur perd le dessin (processus graphique relancé), il rend le canvas vide et remis à zéro.
    canvas.addEventListener("contextrestored", paint);
  }

  return canvas;
};

export const drawScene = (ctx: Ctx, scene: Scene, { backdrop, cursor, showsCrosshair }: FrameView) => {
  const { game, frame } = scene;

  // Le navigateur peut vider le canvas du décor : redessiner le décor ne suffit donc pas à effacer l'image précédente.
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  withTransform(
    ctx,
    () => shake(ctx, scene),
    () => {
      ctx.drawImage(backdrop, 0, 0, VIEW.width, VIEW.height);
      drawLiveDecor(ctx, frame);
      scene.stains.forEach((stain) => drawStain(ctx, stain));
      if (game.boostTicks.mayo > 0) {
        game.enemies.forEach((enemy) => drawMayoPuddle(ctx, enemy, frame));
      }
      drawPlayerRing(ctx, scene);
      spritesOf(ctx, scene, cursor)
        .sort((one, other) => one.depth - other.depth)
        .forEach((sprite) => sprite.draw());
      // Un tir encore contre la mascotte est dans son pot : il lui cacherait le visage.
      game.shots
        .filter((shot) => distanceBetween(shot.position, game.player.position) > SHOT_HIDDEN_DISTANCE)
        .forEach((shot) => drawKetchupShot(ctx, shot, { frame, isSpicy: game.boostTicks.samurai > 0 }));
      game.enemyShots.forEach((shot) => drawEnemyShot(ctx, shot, frame));
      game.thrownBurgers.forEach((burger) => drawThrownBurger(ctx, burger, frame));
      scene.effects.filter((effect) => !isBanner(effect)).forEach((effect) => drawEffect(ctx, effect, frame));
      drawPlayerArrow(ctx, scene);
    },
  );

  scene.effects.filter(isBanner).forEach((effect) => drawEffect(ctx, effect, frame));
  if (showsCrosshair) {
    drawCrosshair(ctx, cursor, frame);
  }
};

// Les bannières ne tremblent pas avec la place.
const isBanner = ({ type }: Effect): boolean => type === "wave" || type === "boss";

const shake = (ctx: Ctx, { effects, frame }: Scene) => {
  const strongest = Math.max(
    0,
    ...effects.map((effect) => (effect.type === "shake" ? 1 - effect.age / EFFECT_TICKS.shake : 0)),
  );
  ctx.translate((noise(frame, 1) - 0.5) * 2 * SHAKE_REACH * strongest, (noise(frame, 2) - 0.5) * 2 * SHAKE_REACH * strongest);
};

const spritesOf = (ctx: Ctx, scene: Scene, cursor: Point): Sprite[] => {
  const { game, frame } = scene;
  const depthOf = ({ x, y }: Point) => x + y;

  const props = MAP.props.map((prop) => ({ depth: depthOf(prop.position), draw: () => drawProp(ctx, prop, frame) }));
  const drops = game.drops.map((drop) => ({ depth: depthOf(drop.position), draw: () => drawDrop(ctx, drop, frame) }));
  const enemies = game.enemies.map((enemy) => ({
    depth: depthOf(enemy.position),
    draw: () => {
      const look = scene.enemyLooks[enemy.id];
      drawVegetable(ctx, enemy.kind, {
        ...toView(enemy.position),
        face: enemyFace(scene, enemy),
        facing: look?.facing ?? 1,
        isWalking: look?.isWalking ?? false,
        seed: enemy.id,
        isStuck: game.boostTicks.mayo > 0,
        frame,
      });
    },
  }));
  const lurkers = game.tick > 0 ? [] : LURKERS.map(({ kind, position }, index) => ({
    depth: depthOf(position),
    draw: () => {
      const enemy = { id: index, kind, position, health: 1, maxHealth: 1, gunCooldownTicks: Number.MAX_SAFE_INTEGER };
      const facing = toView(position).x < toView(game.player.position).x ? 1 : -1;
      drawVegetable(ctx, kind, { ...toView(position), face: enemyFace(scene, enemy), facing, isWalking: false, isStuck: false, seed: index, frame });
    },
  }));
  // La partie finie, la mascotte tombée passe devant tout.
  const mascotDepth = game.isOver ? Number.POSITIVE_INFINITY : depthOf(game.player.position);
  const mascot = { depth: mascotDepth, draw: () => drawPlayer(ctx, scene, cursor) };

  return [...props, ...drops, ...enemies, ...lurkers, mascot];
};

const drawPlayer = (ctx: Ctx, scene: Scene, cursor: Point) => {
  const { game, frame, mascot } = scene;
  const position = toView(game.player.position);

  drawMascot(ctx, {
    ...position,
    frame,
    face: mascotFace(scene),
    facing: mascot.facing,
    isWalking: mascot.isWalking,
    aimAngle: Math.atan2(cursor.y - (position.y - SHOT_HEIGHT), cursor.x - position.x),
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
