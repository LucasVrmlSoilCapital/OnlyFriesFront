import { PLAYER, SPROUT_JUMP, TICKS_PER_SECOND } from "./config";
import { GameState, Jump, Point } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };
const { restTicks, crouchTicks, airTicks, blastRadius, blastDamage } = SPROUT_JUMP;

const bossFacingMascot = (): GameState => addEnemy(gameWithPlayerAt(center), "sprout", east);

const withJump = (game: GameState, jump: Jump): GameState => ({
  ...game,
  enemies: [{ ...game.enemies[0], jump }],
});

// Le boss au dernier tick de son vol, sur le point de retomber en `target`.
const bossAboutToLandAt = (target: Point): GameState =>
  withJump(bossFacingMascot(), { phase: "airborne", ticksLeft: 1, from: east, target });

describe("the jump of the boss", () => {
  test("starts after a while with a crouch that marks where the mascot stands", () => {
    const justBefore = play(bossFacingMascot(), restTicks - 1).state;

    const { state } = play(justBefore, 1);

    expect(justBefore.enemies[0].jump?.phase).toBe("resting");
    expect(state.enemies[0].jump).toEqual({ phase: "crouching", ticksLeft: crouchTicks, target: center });
  });

  test("keeps the boss still while it crouches", () => {
    const crouching = play(bossFacingMascot(), restTicks).state;

    const { state } = play(crouching, crouchTicks - 1);

    expect(state.enemies[0].position).toEqual(crouching.enemies[0].position);
  });

  test("lands on the marked spot after the warning, even when the mascot left it", () => {
    const crouching = play(bossFacingMascot(), restTicks).state;
    const gone = movePlayerTo(crouching, { x: 500, y: 900 });

    const inTheAir = play(gone, crouchTicks + airTicks - 1);
    const { state, events } = play(inTheAir.state, 1);

    expect(inTheAir.events.map((event) => event.type)).not.toContain("bossLanded");
    expect(state.enemies[0].position).toEqual(center);
    expect(events).toContainEqual({ type: "bossLanded", position: center, radius: blastRadius });
  });

  test("blasts a mascot that stayed in the marked circle", () => {
    const game = bossAboutToLandAt({ x: center.x + blastRadius, y: center.y });

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(blastDamage);
  });

  test("blasts for 45 vitamins before the waves make the blows harder", () => {
    const game = bossAboutToLandAt(center);

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(45);
  });

  test("blasts harder at a later wave", () => {
    const game = { ...bossAboutToLandAt(center), waveNumber: 6 };

    const { state } = play(game, 1);

    // 45, plus 13 % par vague après la première : 74,25.
    expect(state.player.vitamins).toBe(74);
  });

  test("spares a mascot that left the marked circle", () => {
    const game = bossAboutToLandAt({ x: center.x + blastRadius + PLAYER.radius + 1, y: center.y });

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(0);
  });

  const bossFlyingOver = (position: Point): GameState =>
    withJump(addEnemy(gameWithPlayerAt(center), "sprout", position), {
      phase: "airborne",
      ticksLeft: 100,
      from: position,
      target: position,
    });

  test("keeps the boss out of reach of the sauce while it flies", () => {
    const { state } = play(bossFlyingOver(center), 30, { ...IDLE, shootAt: east });

    expect(state.enemies[0].health).toBe(state.enemies[0].maxHealth);
  });

  test("keeps a mascot under the flying boss unhurt", () => {
    const { state } = play(bossFlyingOver(center), 30);

    expect(state.player.vitamins).toBe(0);
  });

  test("lets the boss fly over another enemy without pushing it", () => {
    const flying = bossFlyingOver(east);
    const game = addEnemy(flying, "broccoli", { x: east.x + 10, y: east.y });
    const alone = play({ ...game, enemies: [game.enemies[1]] }, 1).state;

    const { state } = play(game, 1);

    expect(state.enemies[1].position).toEqual(alone.enemies[0].position);
  });

  test("leaves the boss on the ground for four seconds before the next one", () => {
    let game = play(bossAboutToLandAt(east), 1).state;
    const phases = new Set<string | undefined>();

    for (let tick = 0; tick < 4 * TICKS_PER_SECOND; tick++) {
      game = play(game, 1).state;
      phases.add(game.enemies[0].jump?.phase);
    }

    expect(phases).toEqual(new Set(["resting"]));
  });

  test("comes back after the boss rested on the ground", () => {
    const landed = play(bossAboutToLandAt(east), 1).state;

    const rested = play(landed, restTicks).state;
    const { state } = play(rested, 1);

    expect(rested.enemies[0].jump?.phase).toBe("resting");
    expect(state.enemies[0].jump?.phase).toBe("crouching");
  });
});
