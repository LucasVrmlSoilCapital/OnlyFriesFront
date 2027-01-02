import { AimedGun, Ammunition, AmmunitionKind, BossKind, BurstPower, DashPower, DropKind, EnemyKind, FanGun, FloretGun, JumpPower, LayersPower, EnemySpec, Prop, RingGun, SpeedUpPower, SplitPower, SporeGun, Point, UpgradeKind } from "./state";

// Distances are in map units, durations in ticks and speeds in units per tick.
export const TICKS_PER_SECOND = 60;

const PROP_RADIUS: Record<Prop["kind"], number> = { barrel: 40, table: 60, sacks: 50, crates: 45, fountain: 85 };

const prop = (kind: Prop["kind"], x: number, y: number): Prop => ({ kind, position: { x, y }, radius: PROP_RADIUS[kind] });

const PROPS: Prop[] = [
  prop("barrel", 300, 300),
  prop("table", 720, 280),
  prop("sacks", 1150, 300),
  prop("barrel", 1720, 300),
  prop("table", 1350, 620),
  prop("crates", 1750, 620),
  prop("barrel", 1000, 650),
  prop("barrel", 700, 700),
  prop("sacks", 650, 1050),
  prop("crates", 300, 1100),
  prop("fountain", 1500, 950),
  prop("sacks", 1720, 1150),
  prop("fountain", 520, 1350),
  prop("crates", 1350, 1300),
  prop("table", 1050, 1400),
  prop("table", 280, 720),
  prop("table", 1700, 1450),
  prop("sacks", 260, 1700),
  prop("barrel", 800, 1700),
  prop("barrel", 1300, 1750),
  prop("crates", 1750, 1800),
];

export const MAP = { width: 2000, height: 2000, props: PROPS };

// Directions given by their coordinates, with no angle: sine and cosine can differ from one engine to another. They
// follow each other going round.
export const EIGHT_DIRECTIONS: Point[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
];

// Five directions 72 degrees apart, given by their coordinates like the eight.
const FIVE_DIRECTIONS: Point[] = [
  { x: 1, y: 0 }, { x: 0.309017, y: 0.951057 }, { x: -0.809017, y: 0.587785 },
  { x: -0.809017, y: -0.587785 }, { x: 0.309017, y: -0.951057 },
];

// The part of the map on screen. Its centre stays at `edgeMargin` from the edges. The three other numbers go from the
// centre to the edges of the screen, with the size of a character added: `reachAcross` across the width (`x - y`),
// `reachUp` and `reachDown` along the height (`x + y`).
export const SIGHT = { edgeMargin: 300, reachAcross: 1240, reachUp: 1400, reachDown: 1720 };

export const PLAYER = { radius: 20, speed: 4, startingBurgers: 2, protectionTicks: 60 };

// The sprint lasts `runTicks` with a full gauge, which refills in `refillTicks` once the key is released.
export const SPRINT = { speedFactor: 1.8, runTicks: 2 * TICKS_PER_SECOND, refillTicks: 6 * TICKS_PER_SECOND };

// The vitamin bar fills with each hit. When it is full, the mascot is healthy and the game is lost.
export const VITAMINS = { full: 100 };

// The pot holds `potSize` shots, one per salvo. Once empty, it refills in `reloadTicks`.
export const KETCHUP = { speed: 12, radius: 6, damage: 1, cooldownTicks: 12, potSize: 24, reloadTicks: TICKS_PER_SECOND };

// Automatic shooting needs no aiming: it keeps a `paceShare` share of the mouse's pace, and only aims at a vegetable at
// most `reach` from the mascot, centre to centre.
export const AUTO_SHOOTING = { paceShare: 2 / 3, reach: 600 };

export const BURGER = { flightTicks: 40, blastRadius: 120, damage: 4, cooldownTicks: 30 };

export const BOOSTS = {
  // A puddle of mayonnaise under the vegetables' feet: they wade.
  mayo: { ticks: 8 * TICKS_PER_SECOND, enemySpeedFactor: 0.4 },
  // The samurai sauce sets the pot on fire: it shoots in rapid fire.
  samurai: { ticks: 8 * TICKS_PER_SECOND, cooldownTicks: 5 },
};

export const CORN_GUN: AimedGun = { type: "aimed", keptDistance: 260, tolerance: 20, range: 400, cooldownTicks: 120 };

// The broccoli throws the florets of its head at a mascot at most `range` from it. Each throw leaves it thinner and
// faster: `into` says what it becomes, down to the bare stalk, which throws nothing more.
export const FLORET_GUN: FloretGun = {
  type: "floret",
  ammunition: "floret",
  into: "broccoliTwoFlorets",
  range: 520,
  cooldownTicks: 3 * TICKS_PER_SECOND,
  windupTicks: 36,
};

export const SECOND_FLORET_GUN: FloretGun = { ...FLORET_GUN, into: "broccoliCrownOnly" };

export const CROWN_GUN: FloretGun = { ...FLORET_GUN, ammunition: "crown", into: "broccoliStalk" };

// What the broccoli keeps at every stage: its life, its points and its hits do not change.
const BROCCOLI_SHARED_FIGURES = { health: 6, contactDamage: 25, points: 30, isBoss: false, power: null };

// The mushroom sows from any distance, even off screen: its first patches can appear before it does.
export const MUSHROOM_GUN: SporeGun = { type: "spores", keptDistance: 260, tolerance: 20, cooldownTicks: 4 * TICKS_PER_SECOND };

// The patch the mushroom sows: a warning circle, then spores that raise the vitamins, faster the longer the mascot
// stays in them.
export const SPORE_PATCH = {
  radius: 130,
  warningTicks: TICKS_PER_SECOND,
  bloomTicks: 10 * TICKS_PER_SECOND,
  vitaminsPerSecondOnEntering: 8,
  vitaminsPerSecondAddedEachSecond: 12,
  // The time outside any hatched patch after which the damage starts again from the entry damage.
  ticksOutBeforeReset: TICKS_PER_SECOND,
};

// King Sprout spits rings of sixteen leaves in a row, every other one turned: the player slips through the gaps.
export const SPROUT_RING: RingGun = {
  type: "ring",
  cooldownTicks: 2.5 * TICKS_PER_SECOND,
  nearDeathCooldownTicks: 1.2 * TICKS_PER_SECOND,
  volleys: 3,
  volleyGapTicks: 11,
  // On King Sprout's first visit, fewer rings and slower leaves. His next visits alone start from there.
  firstVisit: { volleys: 2, leafSpeed: 5.5 },
};

export const TOMATO_BURST: BurstPower = { type: "burst", ammunition: "seed" };

export const PEAPOD_SPLIT: SplitPower = { type: "split", into: "pea" };

export const CHILI_DASH: DashPower = { type: "dash", range: 320, windupTicks: 36, dashTicks: 28, dashSpeed: 11, restTicks: 90, leavesFire: true };

// The trail is a line of round fires, one every `ticksBetweenFlames` of the dash.
export const FIRE_TRAIL = { radius: 22, ticksBetweenFlames: 3, burnTicks: 2 * TICKS_PER_SECOND, vitaminsPerSecond: 10 };

export const ONION_LAYERS: LayersPower = { type: "layers", count: 3, addedSpeed: 0.6 };

// The only cloud an onion lets go, when it loses its first layer. It flies toward the mascot at `speed`, faster than
// her run, then stays stuck to her for `stuckTicks`. While she carries one, she cries and each squirt of ketchup goes
// off beside the aim: `scatter` is the largest offset, as a share of the distance covered, which is 25 degrees.
export const ONION_CLOUD = {
  speed: 8.5,
  stuckTicks: 3 * TICKS_PER_SECOND,
  scatter: 0.466,
};

// Vegetables within `reach` of a garlic, centre to centre, walk `speedFactor` times faster.
export const GARLIC_SPEED_UP: SpeedUpPower = { type: "speedUp", reach: 220, speedFactor: 1.4 };

// The player sees the circle during the crouch and the flight: time enough to walk out of it.
export const SPROUT_JUMP: JumpPower = {
  type: "jump",
  restTicks: 4 * TICKS_PER_SECOND,
  crouchTicks: 36,
  airTicks: 42,
  blastRadius: 160,
  blastDamage: 45,
};

// Baron Chicory throws three fans of bitter leaves, each toward where the mascot is then, and charges in a straight
// line. He throws his fans from any distance as long as he is on screen: moving away from him does not protect. The
// player steps out of the fan and keeps moving.
export const ENDIVE_FAN: FanGun = { type: "fan", cooldownTicks: 2 * TICKS_PER_SECOND, count: 7, spread: 0.16, volleys: 3, volleyGapTicks: 24 };

export const ENDIVE_CHARGE: DashPower = {
  type: "dash",
  range: 450,
  windupTicks: 48,
  dashTicks: 40,
  dashSpeed: 11,
  restTicks: 3 * TICKS_PER_SECOND,
};

// Once his leaves are lost, he charges more often, throws fewer bitter leaves and the big leaf more often.
export const ENDIVE_HEART_FAN: FanGun = { ...ENDIVE_FAN, count: 5 };

export const ENDIVE_HEART_CHARGE: DashPower = { ...ENDIVE_CHARGE, windupTicks: 36, restTicks: 1.5 * TICKS_PER_SECOND };

// The Baron's big leaf goes toward the mascot, then comes back to him. He only throws it at a mascot at most `reach`
// from him: farther away, a salvo of fans takes its place. The way out lasts `legTicks`, and so does the way back. On
// the way out, its turning point slides toward the mascot by at most `turnPointSpeed` per tick, slower than the mascot
// walks, and stays at most `reach` from the starting point. On the way back, the leaf strays from the straight line by
// `curve` at the widest point of its curve.
export const BIG_LEAF = { radius: 28, damage: 20, reach: 750, turnPointSpeed: 3, legTicks: 90, curve: 180 };

export const ENEMIES: Record<EnemyKind, EnemySpec> = {
  broccoli: { ...BROCCOLI_SHARED_FIGURES, radius: 28, speed: 1, gun: FLORET_GUN },
  broccoliTwoFlorets: { ...BROCCOLI_SHARED_FIGURES, radius: 24, speed: 1.3, gun: SECOND_FLORET_GUN },
  broccoliCrownOnly: { ...BROCCOLI_SHARED_FIGURES, radius: 20, speed: 1.6, gun: CROWN_GUN },
  broccoliStalk: { ...BROCCOLI_SHARED_FIGURES, radius: 16, speed: 2.4, gun: null },
  carrot: { radius: 16, health: 2, speed: 2.5, contactDamage: 10, points: 10, isBoss: false, gun: null, power: null },
  tomato: { radius: 24, health: 3, speed: 1.4, contactDamage: 15, points: 20, isBoss: false, gun: null, power: TOMATO_BURST },
  corn: { radius: 20, health: 3, speed: 1.5, contactDamage: 10, points: 20, isBoss: false, gun: CORN_GUN, power: null },
  peapod: { radius: 24, health: 4, speed: 1.2, contactDamage: 15, points: 20, isBoss: false, gun: null, power: PEAPOD_SPLIT },
  pea: { radius: 12, health: 1, speed: 2.6, contactDamage: 6, points: 5, isBoss: false, gun: null, power: null },
  chili: { radius: 18, health: 4, speed: 1.6, contactDamage: 20, points: 30, isBoss: false, gun: null, power: CHILI_DASH },
  onion: { radius: 32, health: 9, speed: 0.9, contactDamage: 20, points: 45, isBoss: false, gun: null, power: ONION_LAYERS },
  mushroom: { radius: 22, health: 5, speed: 1.3, contactDamage: 15, points: 30, isBoss: false, gun: MUSHROOM_GUN, power: null },
  garlic: { radius: 22, health: 6, speed: 1.2, contactDamage: 10, points: 30, isBoss: false, gun: null, power: GARLIC_SPEED_UP, holdingDistance: 350 },
  sprout: { radius: 60, health: 60, speed: 0.8, contactDamage: 30, points: 300, isBoss: true, gun: SPROUT_RING, power: SPROUT_JUMP, guardCall: { atHealthShare: 0.5 } },
  endive: { radius: 55, health: 80, speed: 0.9, contactDamage: 25, points: 300, isBoss: true, gun: ENDIVE_FAN, power: ENDIVE_CHARGE, bigLeaf: { everySalvos: 3 }, shedding: { into: "endiveHeart", atHealthShare: 0.5 } },
  endiveHeart: { radius: 36, health: 80, speed: 1.6, contactDamage: 25, points: 300, isBoss: true, gun: ENDIVE_HEART_FAN, power: ENDIVE_HEART_CHARGE, bigLeaf: { everySalvos: 2 } },
};

export const CORN_KERNEL = { speed: 5, radius: 7, damage: 12 };

// The pieces of a kernel that pops. They fly until they hit the mascot, a prop or the edge of the map.
export const POPCORN = { speed: CORN_KERNEL.speed, radius: 8, damage: CORN_KERNEL.damage / 2 };

export const FLORET = { speed: 5, radius: 14, damage: CORN_KERNEL.damage };

// The first two florets each burst into four small florets. The crown, the last floret, bursts into a ring of eight.
// The small florets fly until they hit the mascot, a prop or the edge of the map.
export const CROWN = { speed: FLORET.speed, radius: 22, damage: FLORET.damage };

export const SMALL_FLORET = { speed: FLORET.speed, radius: 9, damage: FLORET.damage / 2 };

export const SPROUT_LEAF = { speed: 7, radius: 12, damage: 15 };

export const ENDIVE_LEAF = { speed: 7, radius: 11, damage: 12 };

export const TOMATO_SEED = { speed: 5, radius: 9, damage: 10, reachTicks: 36 };

// The fire balls the chili throws at the end of its dash, one in each of the `directions`. They fly until they hit the
// mascot, a prop or the edge of the map, bending their path to their right: when a ball moves 1 away from its starting
// point, it drifts `bend` to its right.
export const FIRE_BALL = { directions: FIVE_DIRECTIONS, speed: 5, radius: 10, damage: 10, bend: 0.6 };

export const AMMUNITION: Record<AmmunitionKind, Ammunition> = {
  kernel: { ...CORN_KERNEL, burst: { into: "popcorn", shape: "cross" } },
  popcorn: POPCORN,
  floret: { ...FLORET, burst: { into: "smallFloret", shape: "cross" } },
  crown: { ...CROWN, burst: { into: "smallFloret", shape: "ring" } },
  smallFloret: SMALL_FLORET,
  leaf: SPROUT_LEAF,
  bitterLeaf: ENDIVE_LEAF,
  seed: TOMATO_SEED,
  fireBall: FIRE_BALL,
};

const RUNNER_KINDS: EnemyKind[] = ["carrot", "pea", "broccoliStalk"];

// One runner in `oneRunnerIn` cuts off the mascot's path, all its life, from wave `firstWave` on. It walks toward where
// she will be when it gets there, if she carries on as in the last tick. It aims at most at where she will be in
// `longestLeadTicks`. When it is at most `straightWalkRange` from her, it walks straight at her.
export const PATH_CUTTING = { runnerKinds: RUNNER_KINDS, oneRunnerIn: 2, firstWave: 3, straightWalkRange: 120, longestLeadTicks: 1.5 * TICKS_PER_SECOND };

const SURROUNDING_KINDS: EnemyKind[] = ["carrot", "tomato", "peapod", "pea", "chili", "onion", "broccoliStalk"];

// From wave `firstWave` on, each vegetable of one of these kinds, except the runners that cut off her path, keeps one
// of the mascot's eight sides all its life. While it is not on that side, it goes around her, at `ringRadius` from her,
// by the shorter of the two ways that stays inside the map and clear of the props. It walks straight at her when both
// are closed, and when it is at most `straightWalkRange` from her.
export const SURROUND = { kinds: SURROUNDING_KINDS, firstWave: 3, ringRadius: 220, straightWalkRange: 60 };

// The bosses of each boss wave, in order. After the last turn, the list starts over.
const BOSS_TURNS: BossKind[][] = [["endive"], ["sprout"], ["sprout", "endive"]];

// If they arrived behind the crowd, these vegetables would come too late: the mushroom would sow at the end, and the
// garlic would have nobody left to speed up.
const FIRST_TO_ENTER: EnemyKind[] = ["mushroom", "garlic"];

export const WAVES = {
  // The next wave arrives after this pause, once all enemies are beaten.
  pauseTicks: 3 * TICKS_PER_SECOND,
  // The highest number of enemies alive at once, so that the game stays smooth and the square readable. A pod counts
  // for three: it releases three peas.
  aliveLimit: 40,
  // At each wave all enemies walk a little faster, up to a ceiling: in the player's sight, none walks as fast as the
  // mascot. Out of her sight, they hurry and can go faster than she does: crossing the map does not keep the player
  // waiting. In the player's sight, a vegetable sped up by a garlic does not go over `highestSpeedNearGarlic`, just
  // under the mascot's speed.
  speed: { addedPerWave: 0.1, highestFactor: 1.5, hurryFactor: 2, highestSpeedNearGarlic: 3.9 },
  // What an enemy's life gains at each wave, as a share of its starting life. The boss has its own rule.
  healthAddedPerWave: 0.02,
  // What the enemies' hits gain at each wave, as a share of their starting damage, boss included.
  damageAddedPerWave: 0.13,
  // The kinds that enter at the head of their wave, ahead of all the others.
  firstToEnter: FIRST_TO_ENTER,
  // Number of enemies of a type at its first wave, then what each following wave adds.
  enemies: {
    carrot: { firstWave: 1, count: 4, addedPerWave: 1 },
    broccoli: { firstWave: 2, count: 1, addedPerWave: 0.5 },
    corn: { firstWave: 3, count: 1, addedPerWave: 0.5 },
    tomato: { firstWave: 4, count: 2, addedPerWave: 0.5 },
    peapod: { firstWave: 6, count: 2, addedPerWave: 1 },
    chili: { firstWave: 7, count: 2, addedPerWave: 1 },
    onion: { firstWave: 8, count: 1, addedPerWave: 1 },
    mushroom: { firstWave: 11, count: 1, addedPerWave: 0.5 },
    garlic: { firstWave: 13, count: 1, addedPerWave: 0.5 },
  },
  // Every `everyWaves` waves, the bosses of one turn of `turns` replace the wave, with a few carrots. Their life is
  // multiplied by the number of the boss visit. When several come together, each one keeps only `duoHealthShare` of it.
  boss: {
    everyWaves: 5,
    escortCarrots: 4,
    turns: BOSS_TURNS,
    duoHealthShare: 0.6,
    // In the duo, the bosses attack in turns: once an attack is over, the next one still waits this long.
    duoAttackGapTicks: 0.25 * TICKS_PER_SECOND,
    // What each new visit adds to the one before: with no limit for a boss alone, at most `duoHighestHardenings` times
    // for the duo.
    eachLaterVisit: { addedVolleys: 1, shotSpeedFactor: 1.15 },
    duoHighestHardenings: 1,
  },
};

// The highest level of each upgrade. Those with several get stronger when the player takes them again.
const HIGHEST_UPGRADE_LEVELS: Record<UpgradeKind, number> = { multiShot: 2, blast: 2, sprint: 2, bigPot: 1, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 1, fricadelleSpeciale: 1, forkPush: 1 };

// After a beaten boss, the player chooses an upgrade or a weapon, kept until the end of the game.
export const UPGRADES = {
  // Time to watch the boss fall before the game stops for the choice.
  offerDelayTicks: 1.5 * TICKS_PER_SECOND,
  highestLevels: HIGHEST_UPGRADE_LEVELS,
  // The number of cards the player chooses between.
  cardsPerOffer: 3,
  // Each level adds a squirt of ketchup to every shot, beside the others, and lengthens the wait between two shots by
  // `addedCooldownShare`: without this, a good player's games drag on forever.
  multiShot: { spacing: 26, addedCooldownShare: 0.7 },
  // Each level widens the blast of the burgers. The free burgers make it useful right away.
  blast: { addedRadius: 60, offeredBurgers: 2 },
  // Each level adds this much sprint time to a full gauge.
  sprint: { addedRunTicks: TICKS_PER_SECOND },
  // The big pot holds more shots and refills more slowly.
  bigPot: { potSize: 36, reloadTicks: 1.5 * TICKS_PER_SECOND },
  // The salt makes each squirt hurt more and takes up room in the pot, ordinary or big.
  salt: { shotDamage: 2, lostPotShare: 1 / 3 },
  // The sauces picked up last longer.
  doubleSauce: { sauceTicks: 12 * TICKS_PER_SECOND },
  // The pickle takes one hit instead of the mascot, then comes back after this time.
  pickle: { returnTicks: 20 * TICKS_PER_SECOND },
  // A beaten vegetable leaves a puddle of tartare where it falls. The vegetables wade in it as in the mayonnaise. A
  // boss leaves none and is not slowed by them.
  tartare: { radius: 45, puddleTicks: 3 * TICKS_PER_SECOND, enemySpeedFactor: BOOSTS.mayo.enemySpeedFactor },
  // The sprint leaves a trail of round fires, one every `ticksBetweenFlames`. A vegetable that touches one loses
  // `burnDamage` of life, then nothing more for `ticksBetweenBurns`. With this upgrade, the empty sprint gauge refills
  // in `sprintRefillTicks`.
  piliPili: { radius: 22, ticksBetweenFlames: 4, burnTicks: 1.5 * TICKS_PER_SECOND, burnDamage: 1, ticksBetweenBurns: 0.5 * TICKS_PER_SECOND, sprintRefillTicks: 9 * TICKS_PER_SECOND },
  // The fry fork multiplies the wait between two ketchup shots by `cooldownFactor`.
  picAFrites: { cooldownFactor: 2 },
  // The fricadelle does this damage to each vegetable it goes through, on the way out and then on the way back.
  fricadelle: { damage: 4, reach: 400, speed: 7, samuraiSpeed: 11, radius: 12 },
  // The special fricadelle bursts at the end of its flight: the vegetables its blast touches, of radius `burstRadius`,
  // lose `burstDamage` of life. It comes back `returnSpeedFactor` times as fast.
  fricadelleSpeciale: { burstRadius: 70, burstDamage: 2, returnSpeedFactor: 0.75 },
  // The fork push knocks back by `distance` each vegetable a fork goes through, except a boss. It lengthens the wait
  // between two shots by `addedCooldownShare`.
  forkPush: { distance: 40, addedCooldownShare: 0.2 },
};

// The chances are between 0 and 1 for a beaten enemy, which drops only one object at a time.
export const DROPS = {
  radius: 14,
  friesChance: 0.15,
  burgerChance: 0.04,
  mayoChance: 0.03,
  samuraiChance: 0.03,
  friesVitamins: 20,
  // The time each object stays on the square before it disappears.
  lastingTicks: {
    fries: 30 * TICKS_PER_SECOND,
    burger: 30 * TICKS_PER_SECOND,
    mayo: 30 * TICKS_PER_SECOND,
    samurai: 30 * TICKS_PER_SECOND,
  } satisfies Record<DropKind, number>,
  // The last seconds of an object, during which it blinks.
  blinkingTicks: 5 * TICKS_PER_SECOND,
};

// A game that goes beyond this pace since its start is marked as cheated. Bots that cannot die barely reach it.
export const SCORE_LIMIT = { highestPointsPerSecond: 34 };

// Sorted by score: a game's diagnosis is the last one whose limit is reached.
export const DIAGNOSIS_TIERS = [
  { minimumScore: 0, diagnosis: "Artères impeccables" },
  { minimumScore: 500, diagnosis: "Petit gras sous surveillance" },
  { minimumScore: 1200, diagnosis: "Sang légèrement mayonnaise" },
  { minimumScore: 2400, diagnosis: "Artères bien tartinées" },
  { minimumScore: 4500, diagnosis: "Appelez un cardiologue" },
];
