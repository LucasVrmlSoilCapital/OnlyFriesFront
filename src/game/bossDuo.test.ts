import { BIG_LEAF, ENDIVE_CHARGE, ENDIVE_FAN, ENEMIES, KETCHUP, SPROUT_JUMP, SPROUT_RING, TICKS_PER_SECOND, UPGRADES, WAVES } from "./config";
import { BossKind, Enemy, EnemyKind, GameState, StepResult } from "./state";
import { IDLE, play, playWaveAt } from "./testGames";
import { isAwaitingUpgrade } from "./upgrades";

const center = { x: 500, y: 850 };

const duoWave = 15;

const bossesOf = (game: GameState) => game.enemies.filter((enemy) => ENEMIES[enemy.kind].isBoss);

// La vague 15 à son arrivée, avec une mascotte qui ne craint rien.
const gameWithDuo = (): GameState => {
  const { state } = playWaveAt(center, duoWave);

  return { ...state, player: { ...state.player, protectedTicks: 100_000 } };
};

const { duoAttackGapTicks } = WAVES.boss;

const bossOf = (game: GameState, kind: BossKind): Enemy => game.enemies.filter((enemy) => enemy.kind === kind)[0];

// Les deux boss sans escorte, à 500 de la mascotte, hors de portée de la charge du Baron et sans saut ni charge en
// vue. `changes` décide de l'attaque que chacun a de prête.
const duoApart = (changes: { sprout: Partial<Enemy>; endive: Partial<Enemy> }): GameState => {
  const game = keepOnlyEnemiesOf(gameWithDuo(), ["sprout", "endive"]);
  const resting = { phase: "resting" as const, ticksLeft: 100_000, direction: { x: 1, y: 0 } };
  const sprout = { ...bossOf(game, "sprout"), position: { x: center.x, y: 350 }, gunCooldownTicks: 100_000, jump: null, ...changes.sprout };
  const endive = { ...bossOf(game, "endive"), position: { x: 1000, y: center.y }, gunCooldownTicks: 100_000, dash: resting, ...changes.endive };

  return { ...game, enemies: [sprout, endive] };
};

// Les ticks, à partir de 1, où chaque sorte de projectile ou d'élan apparaît.
const firstTickByAttackIn = (start: GameState, ticks: number): Record<string, number> => {
  const firstTickByAttack: Record<string, number> = {};
  let game = start;
  for (let tick = 1; tick <= ticks; tick++) {
    game = play(game, 1).state;
    const visibleAttacks = [
      ...game.enemyShots.map((shot) => shot.kind),
      ...game.enemies.filter((enemy) => enemy.dash?.phase === "windup").map(() => "windup"),
      ...game.enemies.filter((enemy) => enemy.jump?.phase === "crouching").map(() => "crouch"),
    ];
    visibleAttacks.forEach((attack) => (firstTickByAttack[attack] ??= tick));
  }

  return firstTickByAttack;
};

const ringSalvoTicks = (SPROUT_RING.volleys - 1) * SPROUT_RING.volleyGapTicks;
const jumpTicks = SPROUT_JUMP.crouchTicks + SPROUT_JUMP.airTicks;
const readyToFire = { gunCooldownTicks: 1 };
const readyToJump = { jump: { phase: "resting" as const, ticksLeft: 1 } };
const readyToCharge = { dash: null };

describe("the attacks of the duo", () => {
  test("follow each other: the fans wait until the rings are thrown, and a moment more", () => {
    const game = duoApart({ sprout: readyToFire, endive: readyToFire });

    const firstTickByAttack = firstTickByAttackIn(game, 200);

    expect(firstTickByAttack.leaf).toBe(1);
    expect(firstTickByAttack.bitterLeaf).toBe(1 + ringSalvoTicks + duoAttackGapTicks);
  });

  test("follow each other: the charge waits until the jump is over, and a moment more", () => {
    const inChargeRange = { position: { x: center.x + ENDIVE_CHARGE.range - 50, y: center.y } };
    const game = duoApart({ sprout: readyToJump, endive: { ...inChargeRange, ...readyToCharge } });

    const firstTickByAttack = firstTickByAttackIn(game, 200);

    expect(firstTickByAttack.crouch).toBe(1);
    expect(firstTickByAttack.windup).toBe(1 + jumpTicks + duoAttackGapTicks);
  });

  test("follow each other: the rings wait until the charge is over, and a moment more", () => {
    const inChargeRange = { position: { x: center.x + ENDIVE_CHARGE.range - 50, y: center.y } };
    const game = duoApart({ sprout: readyToFire, endive: { ...inChargeRange, ...readyToCharge } });

    const firstTickByAttack = firstTickByAttackIn(game, 200);

    expect(firstTickByAttack.windup).toBe(1);
    expect(firstTickByAttack.leaf).toBe(1 + ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks + duoAttackGapTicks);
  });

  test("follow each other: the rings wait until the big leaf turns back, and a moment more", () => {
    const aboutToThrowTheBigLeaf = { ...readyToFire, salvosFired: 1 };
    const game = duoApart({ sprout: { gunCooldownTicks: 2 }, endive: aboutToThrowTheBigLeaf });

    const firstTickByAttack = firstTickByAttackIn(game, 200);

    expect(firstTickByAttack.leaf).toBe(1 + BIG_LEAF.legTicks + duoAttackGapTicks);
  });

  test("go to the boss that waited when both are ready again", () => {
    const fanSalvoTicks = (ENDIVE_FAN.volleys - 1) * ENDIVE_FAN.volleyGapTicks;
    // Le chou a son saut prêt au tick même où l'éventail du Baron peut partir.
    const jumpAsTheFanMayStart = { jump: { phase: "resting" as const, ticksLeft: 1 + ringSalvoTicks + duoAttackGapTicks } };
    const game = duoApart({ sprout: { ...readyToFire, ...jumpAsTheFanMayStart }, endive: readyToFire });

    const firstTickByAttack = firstTickByAttackIn(game, 300);

    expect(firstTickByAttack.bitterLeaf).toBe(1 + ringSalvoTicks + duoAttackGapTicks);
    expect(firstTickByAttack.crouch).toBe(firstTickByAttack.bitterLeaf + fanSalvoTicks + duoAttackGapTicks);
  });

  test("do not concern a boss alone, which jumps while it throws its rings", () => {
    const duo = duoApart({ sprout: { ...readyToFire, jump: { phase: "resting", ticksLeft: 2 } }, endive: {} });
    const [sprout] = duo.enemies;

    const firstTickByAttack = firstTickByAttackIn({ ...duo, enemies: [sprout] }, 10);

    expect(firstTickByAttack.leaf).toBe(1);
    expect(firstTickByAttack.crouch).toBe(2);
  });

  test("do not wait for a boss that has fallen", () => {
    const game = duoApart({ sprout: readyToFire, endive: readyToFire });
    const ringsThrown = play(game, 1).state;
    const [, endive] = ringsThrown.enemies;

    const { state } = play({ ...ringsThrown, enemies: [endive], enemyShots: [] }, 1);

    expect(state.enemyShots.map((shot) => shot.kind)).toContain("bitterLeaf");
  });
});

// La partie avec les seuls boss de ces sortes, sans leur escorte.
const keepOnlyEnemiesOf = (game: GameState, kinds: EnemyKind[]): GameState => ({
  ...game,
  enemies: game.enemies.filter((enemy) => kinds.includes(enemy.kind)),
});

// Les attaques des boss visibles après un tick.
const attacksOf = ({ state, events }: StepResult): string[] => [
  ...state.enemyShots.map((shot) => shot.kind),
  ...state.bigLeaves.map(() => "big leaf"),
  ...state.enemies.filter((enemy) => enemy.dash?.phase === "dashing").map(() => "charge"),
  ...events.filter((event) => event.type === "bossLanded").map(() => "jump"),
];

const attacksSeenOver = (startingGame: GameState, ticks: number): Set<string> => {
  let game = startingGame;
  const attacks: string[] = [];

  for (let tick = 0; tick < ticks; tick++) {
    const step = play(game, 1);
    attacks.push(...attacksOf(step));
    game = step.state;
  }

  return new Set(attacks);
};

describe("the two bosses at wave 15", () => {
  test("arrive together, with the carrots", () => {
    const { state } = playWaveAt(center, duoWave);

    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["sprout", "endive", "carrot", "carrot", "carrot", "carrot"]);
  });

  test("are announced once", () => {
    const { events } = playWaveAt(center, duoWave);

    expect(events.filter((event) => event.type === "bossArrived")).toEqual([{ type: "bossArrived", wave: duoWave }]);
  });

  test("each have less life than alone at that wave", () => {
    const { state } = playWaveAt(center, duoWave);

    const [sprout, endive] = bossesOf(state);
    // Seuls à la vague 15, ils auraient trois fois leur vie de départ : 180 et 240. Dans le duo, 60 % de cela.
    expect([sprout.health, sprout.maxHealth]).toEqual([108, 108]);
    expect([endive.health, endive.maxHealth]).toEqual([144, 144]);
  });

  test("each use all their attacks", () => {
    const game = gameWithDuo();

    const attacks = attacksSeenOver(game, 40 * TICKS_PER_SECOND);

    expect(attacks).toEqual(new Set(["leaf", "jump", "bitterLeaf", "big leaf", "charge"]));
  });

  test("hold the next wave while one of them stands", () => {
    const game = keepOnlyEnemiesOf(gameWithDuo(), ["endive"]);

    const { state } = play(game, WAVES.pauseTicks);

    expect(state.waveNumber).toBe(duoWave);
  });

  test("let the next wave come once both are beaten", () => {
    const duo = keepOnlyEnemiesOf(gameWithDuo(), ["sprout", "endive"]);
    // Toutes les améliorations prises : aucun choix n'arrête la partie.
    const upgrades = { multiShot: 2, blast: 2, sprint: 2, bigPot: 1, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 1 };
    const game = { ...duo, upgrades, enemies: duo.enemies.map((boss) => ({ ...boss, health: 0 })) };

    const { state } = play(game, WAVES.pauseTicks);

    expect(bossesOf(state)).toEqual([]);
    expect(state.waveNumber).toBe(duoWave + 1);
  });
});

// Le duo sans escorte, les boss de ces sortes à un tir de leur fin, à côté de la mascotte.
const duoWithBossesAboutToFall = (fallingKinds: EnemyKind[]): GameState => {
  const game = keepOnlyEnemiesOf(gameWithDuo(), ["sprout", "endive"]);
  const enemies = game.enemies.map((boss) =>
    fallingKinds.includes(boss.kind)
      ? { ...boss, position: { x: center.x + 300, y: center.y }, health: KETCHUP.damage, hasCalledGuard: true, jump: null }
      : { ...boss, position: { x: 1800, y: 200 } },
  );

  return { ...game, enemies };
};

const shootEast = { ...IDLE, shootAt: { x: center.x + 300, y: center.y } };

describe("the upgrade after the duo", () => {
  test("is not offered while one of the two bosses stands", () => {
    const game = duoWithBossesAboutToFall(["sprout"]);

    const { state } = play(game, 60, shootEast);

    expect(bossesOf(state).map((boss) => boss.kind)).toEqual(["endive"]);
    expect(state.upgradeOfferTicks).toBeNull();
  });

  test("is offered once when the last of the two falls", () => {
    const gameWithOneBossLeft = play(duoWithBossesAboutToFall(["sprout"]), 5 * TICKS_PER_SECOND, shootEast).state;
    const lastBoss = { ...gameWithOneBossLeft.enemies[0], health: 0 };

    const gameAwaitingUpgrade = play({ ...gameWithOneBossLeft, enemies: [lastBoss] }, UPGRADES.offerDelayTicks + 1).state;
    const gameAfterUpgrade = play(gameAwaitingUpgrade, 1, { ...IDLE, chosenUpgrade: gameAwaitingUpgrade.upgradeOffer[0] }).state;
    const gameTenSecondsLater = play(gameAfterUpgrade, 10 * TICKS_PER_SECOND).state;

    expect(isAwaitingUpgrade(gameAwaitingUpgrade)).toBe(true);
    expect(gameTenSecondsLater.upgradeOfferTicks).toBeNull();
  });
});
