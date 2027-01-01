import { AimedGun, Ammunition, AmmunitionKind, BossKind, BurstPower, DashPower, DropKind, EnemyKind, FanGun, FloretGun, JumpPower, LayersPower, EnemySpec, Prop, RingGun, SpeedUpPower, SplitPower, SporeGun, Point, UpgradeKind } from "./state";

// Les distances sont en unités de la carte, les durées en ticks et les vitesses en unités par tick.
export const TICKS_PER_SECOND = 60;

// Chaque sorte de décor a sa taille.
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

// Des directions données par leurs coordonnées, sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre. Elles
// se suivent en tournant.
export const EIGHT_DIRECTIONS: Point[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
];

// Cinq directions à 72 degrés l'une de l'autre, données par leurs coordonnées comme les huit.
const FIVE_DIRECTIONS: Point[] = [
  { x: 1, y: 0 }, { x: 0.309017, y: 0.951057 }, { x: -0.809017, y: 0.587785 },
  { x: -0.809017, y: -0.587785 }, { x: 0.309017, y: -0.951057 },
];

// La part de la carte à l'écran. Son centre reste à `edgeMargin` des bords. Les trois autres nombres vont du
// centre aux bords de l'écran, avec la taille d'un personnage en plus : `reachAcross` sur la largeur (`x - y`),
// `reachUp` et `reachDown` sur la hauteur (`x + y`).
export const SIGHT = { edgeMargin: 300, reachAcross: 1240, reachUp: 1400, reachDown: 1720 };

export const PLAYER = { radius: 20, speed: 4, startingBurgers: 2, protectionTicks: 60 };

// La course dure `runTicks` avec une jauge pleine, qui se remplit en `refillTicks` une fois la touche relâchée.
export const SPRINT = { speedFactor: 1.8, runTicks: 2 * TICKS_PER_SECOND, refillTicks: 6 * TICKS_PER_SECOND };

// La barre de vitamines se remplit à chaque coup. Quand elle est pleine, la mascotte est en bonne santé et la partie est perdue.
export const VITAMINS = { full: 100 };

// Le pot contient `potSize` tirs, un par salve. Vide, il se recharge en `reloadTicks`.
export const KETCHUP = { speed: 12, radius: 6, damage: 1, cooldownTicks: 12, potSize: 24, reloadTicks: TICKS_PER_SECOND };

// Le tir automatique ne demande pas de viser : il garde la part `paceShare` de la cadence de la souris, et ne vise
// qu'un légume à `reach` de la mascotte au plus, de centre à centre.
export const AUTO_SHOOTING = { paceShare: 2 / 3, reach: 600 };

export const BURGER = { flightTicks: 40, blastRadius: 120, damage: 4, cooldownTicks: 30 };

export const BOOSTS = {
  // Une flaque de mayonnaise sous les pieds des légumes : ils pataugent.
  mayo: { ticks: 8 * TICKS_PER_SECOND, enemySpeedFactor: 0.4 },
  // La sauce samouraï met le feu au pot : il tire en rafale.
  samurai: { ticks: 8 * TICKS_PER_SECOND, cooldownTicks: 5 },
};

export const CORN_GUN: AimedGun = { type: "aimed", keptDistance: 260, tolerance: 20, range: 400, cooldownTicks: 120 };

// Le brocoli lance les fleurons de sa tête à une mascotte à `range` de lui au plus. Chaque tir le laisse plus mince
// et plus vif : `into` dit ce qu'il devient, jusqu'au trognon nu, qui ne lance plus rien.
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

// Ce que le brocoli garde à chaque stade : sa vie, ses points et ses coups ne changent pas.
const BROCCOLI_SHARED_FIGURES = { health: 6, contactDamage: 25, points: 30, isBoss: false, power: null };

// Le champignon sème de toute distance, même hors de l'écran : ses premières plaques peuvent apparaître avant lui.
export const MUSHROOM_GUN: SporeGun = { type: "spores", keptDistance: 260, tolerance: 20, cooldownTicks: 4 * TICKS_PER_SECOND };

// La plaque que le champignon sème : un cercle d'alerte, puis des spores qui font monter les vitamines, d'autant plus
// vite que la mascotte y reste longtemps.
export const SPORE_PATCH = {
  radius: 130,
  warningTicks: TICKS_PER_SECOND,
  bloomTicks: 10 * TICKS_PER_SECOND,
  vitaminsPerSecondOnEntering: 8,
  vitaminsPerSecondAddedEachSecond: 12,
  // Le temps hors de toute plaque éclose après lequel les dégâts repartent de ceux de l'entrée.
  ticksOutBeforeReset: TICKS_PER_SECOND,
};

// Le Roi Chou crache des anneaux de seize feuilles à la suite, un sur deux tourné : le joueur se glisse par les trous.
export const SPROUT_RING: RingGun = {
  type: "ring",
  cooldownTicks: 2.5 * TICKS_PER_SECOND,
  nearDeathCooldownTicks: 1.2 * TICKS_PER_SECOND,
  volleys: 3,
  volleyGapTicks: 11,
  // À la première venue du Roi Chou, moins d'anneaux et des feuilles plus lentes. Ses venues seul suivantes partent
  // de là.
  firstVisit: { volleys: 2, leafSpeed: 5.5 },
};

export const TOMATO_BURST: BurstPower = { type: "burst", ammunition: "seed" };

export const PEAPOD_SPLIT: SplitPower = { type: "split", into: "pea" };

export const CHILI_DASH: DashPower = { type: "dash", range: 320, windupTicks: 36, dashTicks: 28, dashSpeed: 11, restTicks: 90, leavesFire: true };

// La traînée est une file de feux ronds, un tous les `ticksBetweenFlames` de la charge.
export const FIRE_TRAIL = { radius: 22, ticksBetweenFlames: 3, burnTicks: 2 * TICKS_PER_SECOND, vitaminsPerSecond: 10 };

export const ONION_LAYERS: LayersPower = { type: "layers", count: 3, addedSpeed: 0.6 };

// Le seul nuage qu'un oignon lâche, à sa première couche perdue. Il vole vers la mascotte à `speed`, plus vite que sa
// course, puis reste `stuckTicks` collé à elle. Tant qu'elle en porte un, elle pleure et chaque giclée de ketchup part à
// côté de la visée : `scatter` est le plus grand écart, en part de la distance parcourue, soit 25 degrés.
export const ONION_CLOUD = {
  speed: 8.5,
  stuckTicks: 3 * TICKS_PER_SECOND,
  scatter: 0.466,
};

// Les légumes à `reach` d'un ail, de centre à centre, marchent `speedFactor` fois plus vite.
export const GARLIC_SPEED_UP: SpeedUpPower = { type: "speedUp", reach: 220, speedFactor: 1.4 };

// Le joueur voit le cercle pendant l'accroupissement et le vol : le temps d'en sortir en marchant.
export const SPROUT_JUMP: JumpPower = {
  type: "jump",
  restTicks: 4 * TICKS_PER_SECOND,
  crouchTicks: 36,
  airTicks: 42,
  blastRadius: 160,
  blastDamage: 45,
};

// Le Baron Chicon lance trois éventails de feuilles amères, chacun vers la mascotte là où elle est alors, et charge
// en ligne droite. Il lance ses éventails de toute distance tant qu'il est à l'écran : s'éloigner de lui ne protège pas. Le
// joueur sort de l'éventail et ne s'arrête pas.
export const ENDIVE_FAN: FanGun = { type: "fan", cooldownTicks: 2 * TICKS_PER_SECOND, count: 7, spread: 0.16, volleys: 3, volleyGapTicks: 24 };

export const ENDIVE_CHARGE: DashPower = {
  type: "dash",
  range: 450,
  windupTicks: 48,
  dashTicks: 40,
  dashSpeed: 11,
  restTicks: 3 * TICKS_PER_SECOND,
};

// Ses feuilles perdues, il charge plus souvent, lance moins de feuilles amères et plus souvent la grande feuille.
export const ENDIVE_HEART_FAN: FanGun = { ...ENDIVE_FAN, count: 5 };

export const ENDIVE_HEART_CHARGE: DashPower = { ...ENDIVE_CHARGE, windupTicks: 36, restTicks: 1.5 * TICKS_PER_SECOND };

// La grande feuille du Baron part vers la mascotte, puis revient à lui. Il ne la lance que vers une mascotte à `reach`
// de lui au plus : plus loin, une salve d'éventails prend sa place. L'aller dure `legTicks`, le retour aussi. À
// l'aller, son demi-tour glisse vers la mascotte de `turnPointSpeed` par tick au plus, moins vite que la mascotte ne
// marche, et reste à `reach` au plus du point de départ. Au retour, la feuille s'écarte de la ligne droite de `curve`
// au plus fort de sa courbe.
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

// Les morceaux d'un grain qui éclate. Ils filent jusqu'à la mascotte, un décor ou le bord de la carte.
export const POPCORN = { speed: CORN_KERNEL.speed, radius: 8, damage: CORN_KERNEL.damage / 2 };

export const FLORET = { speed: 5, radius: 14, damage: CORN_KERNEL.damage };

// Les deux premiers fleurons éclatent chacun en quatre petits fleurons. La couronne, le dernier fleuron, éclate en un
// anneau de huit. Les petits fleurons filent jusqu'à la mascotte, un décor ou le bord de la carte.
export const CROWN = { speed: FLORET.speed, radius: 22, damage: FLORET.damage };

export const SMALL_FLORET = { speed: FLORET.speed, radius: 9, damage: FLORET.damage / 2 };

export const SPROUT_LEAF = { speed: 7, radius: 12, damage: 15 };

export const ENDIVE_LEAF = { speed: 7, radius: 11, damage: 12 };

export const TOMATO_SEED = { speed: 5, radius: 9, damage: 10, reachTicks: 36 };

// Les boules de feu que le piment lance à la fin de sa charge, une dans chacune des `directions`. Elles filent jusqu'à
// la mascotte, un décor ou le bord de la carte, en courbant leur route vers leur droite : quand une boule s'éloigne de 1
// de son point de départ, elle se déporte de `bend` vers sa droite.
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

// Un coureur sur `oneRunnerIn` coupe la route de la mascotte, toute sa vie, à partir de la vague `firstWave`. Il marche
// vers la place où elle sera quand il y arrivera, si elle continue comme au dernier tick. Il vise au plus loin la place
// où elle sera dans `longestLeadTicks`. Quand il est à `straightWalkRange` d'elle au plus, il marche droit sur elle.
export const PATH_CUTTING = { runnerKinds: RUNNER_KINDS, oneRunnerIn: 2, firstWave: 3, straightWalkRange: 120, longestLeadTicks: 1.5 * TICKS_PER_SECOND };

const SURROUNDING_KINDS: EnemyKind[] = ["carrot", "tomato", "peapod", "pea", "chili", "onion", "broccoliStalk"];

// À partir de la vague `firstWave`, chaque légume d'une de ces sortes, sauf les coureurs qui coupent la route, garde
// toute sa vie un des huit côtés de la mascotte. Tant qu'il n'est pas sur ce côté, il la contourne, à `ringRadius`
// d'elle, par le plus court des deux chemins qui reste dans la carte et hors des décors. Il marche droit sur elle quand
// les deux sont fermés, et quand il est à `straightWalkRange` d'elle au plus.
export const SURROUND = { kinds: SURROUNDING_KINDS, firstWave: 3, ringRadius: 220, straightWalkRange: 60 };

// Les boss de chaque vague de boss, dans l'ordre. Après le dernier tour, la liste reprend au début.
const BOSS_TURNS: BossKind[][] = [["endive"], ["sprout"], ["sprout", "endive"]];

// Arrivés derrière la foule, ces légumes viendraient trop tard : le champignon sèmerait à la fin, et l'ail n'aurait
// plus personne à accélérer.
const FIRST_TO_ENTER: EnemyKind[] = ["mushroom", "garlic"];

export const WAVES = {
  // La vague suivante arrive après cette pause, une fois tous les ennemis battus.
  pauseTicks: 3 * TICKS_PER_SECOND,
  // Le nombre maximum d'ennemis en vie à la fois, pour que le jeu reste fluide et la place lisible. Une cosse compte
  // pour trois : elle libère trois petits pois.
  aliveLimit: 40,
  // À chaque vague tous les ennemis marchent un peu plus vite, jusqu'à un plafond : en vue du joueur, aucun ne marche
  // aussi vite que la mascotte. Hors de sa vue, ils se pressent et peuvent la dépasser : la traversée de la carte ne
  // fait pas attendre. En vue du joueur, un légume accéléré par un
  // ail ne dépasse pas `highestSpeedNearGarlic`, juste sous la vitesse de la mascotte.
  speed: { addedPerWave: 0.1, highestFactor: 1.5, hurryFactor: 2, highestSpeedNearGarlic: 3.9 },
  // Ce que la vie d'un ennemi gagne à chaque vague, en part de sa vie de départ. Le boss a sa propre règle.
  healthAddedPerWave: 0.02,
  // Ce que les coups des ennemis gagnent à chaque vague, en part de leurs dégâts de départ, boss compris.
  damageAddedPerWave: 0.13,
  // Les sortes qui entrent en tête de leur vague, devant toutes les autres.
  firstToEnter: FIRST_TO_ENTER,
  // Nombre d'ennemis d'un type à sa première vague, puis ce que chaque vague suivante ajoute.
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
  // Toutes les `everyWaves` vagues, les boss d'un tour de `turns` remplacent la vague, avec quelques carottes. Leur
  // vie est multipliée par le numéro de la venue d'un boss. Quand ils viennent à plusieurs, chacun n'en garde que
  // `duoHealthShare`.
  boss: {
    everyWaves: 5,
    escortCarrots: 4,
    turns: BOSS_TURNS,
    duoHealthShare: 0.6,
    // Dans le duo, les boss attaquent à tour de rôle : une attaque finie, la suivante attend encore ce temps.
    duoAttackGapTicks: 0.25 * TICKS_PER_SECOND,
    // Ce que chaque nouvelle venue ajoute à la précédente : sans limite pour un boss seul, au plus
    // `duoHighestHardenings` fois pour le duo.
    eachLaterVisit: { addedVolleys: 1, shotSpeedFactor: 1.15 },
    duoHighestHardenings: 1,
  },
};

// Le niveau le plus haut de chaque amélioration. Celles qui en ont plusieurs deviennent plus fortes quand le joueur les
// reprend.
const HIGHEST_UPGRADE_LEVELS: Record<UpgradeKind, number> = { multiShot: 2, blast: 2, sprint: 2, bigPot: 1, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 1, fricadelleSpeciale: 1, forkPush: 1 };

// Après un boss battu, le joueur choisit une amélioration ou une arme, gardée jusqu'à la fin de la partie.
export const UPGRADES = {
  // Le temps de voir le boss tomber avant que la partie s'arrête pour le choix.
  offerDelayTicks: 1.5 * TICKS_PER_SECOND,
  highestLevels: HIGHEST_UPGRADE_LEVELS,
  // Le nombre de cartes entre lesquelles le joueur choisit.
  cardsPerOffer: 3,
  // Chaque niveau ajoute une giclée de ketchup à chaque tir, à côté des autres, et allonge l'attente entre deux
  // tirs de `addedCooldownShare` : sans cela, les parties d'un bon joueur s'éternisent.
  multiShot: { spacing: 26, addedCooldownShare: 0.7 },
  // Chaque niveau élargit le souffle des burgers. Les burgers offerts les font servir tout de suite.
  blast: { addedRadius: 60, offeredBurgers: 2 },
  // Chaque niveau ajoute ce temps de course à une jauge pleine.
  sprint: { addedRunTicks: TICKS_PER_SECOND },
  // Le grand pot contient plus de tirs et se recharge plus lentement.
  bigPot: { potSize: 36, reloadTicks: 1.5 * TICKS_PER_SECOND },
  // Le sel fait plus mal à chaque giclée et prend de la place dans le pot, ordinaire ou grand.
  salt: { shotDamage: 2, lostPotShare: 1 / 3 },
  // Les sauces ramassées durent plus longtemps.
  doubleSauce: { sauceTicks: 12 * TICKS_PER_SECOND },
  // Le cornichon encaisse un coup à la place de la mascotte, puis revient après ce temps.
  pickle: { returnTicks: 20 * TICKS_PER_SECOND },
  // Un légume battu laisse une flaque de tartare là où il tombe. Les légumes y pataugent comme dans la mayonnaise.
  // Un boss n'en laisse pas et n'y ralentit pas.
  tartare: { radius: 45, puddleTicks: 3 * TICKS_PER_SECOND, enemySpeedFactor: BOOSTS.mayo.enemySpeedFactor },
  // Le sprint laisse une traînée de feux ronds, un tous les `ticksBetweenFlames`. Un légume qui en touche un perd
  // `burnDamage` de vie, puis rien de plus pendant `ticksBetweenBurns`. Avec cette amélioration, la jauge de sprint vide
  // se remplit en `sprintRefillTicks`.
  piliPili: { radius: 22, ticksBetweenFlames: 4, burnTicks: 1.5 * TICKS_PER_SECOND, burnDamage: 1, ticksBetweenBurns: 0.5 * TICKS_PER_SECOND, sprintRefillTicks: 9 * TICKS_PER_SECOND },
  // Le pic à frites multiplie par `cooldownFactor` l'attente entre deux tirs du ketchup.
  picAFrites: { cooldownFactor: 2 },
  // La fricadelle fait ces dégâts à chaque légume qu'elle traverse, à l'aller puis au retour.
  fricadelle: { damage: 4, reach: 400, speed: 10, samuraiSpeed: 16, radius: 12 },
  // La fricadelle spéciale éclate au bout de son vol : les légumes que touche son éclat, de rayon `burstRadius`, perdent
  // `burstDamage` de vie. Elle revient `returnSpeedFactor` fois aussi vite.
  fricadelleSpeciale: { burstRadius: 70, burstDamage: 2, returnSpeedFactor: 0.75 },
  // Le coup de fourchette fait reculer de `distance` chaque légume traversé par une fourchette, sauf un boss. Il allonge
  // l'attente entre deux tirs de `addedCooldownShare`.
  forkPush: { distance: 40, addedCooldownShare: 0.2 },
};

// Les chances sont entre 0 et 1 pour un ennemi battu, qui ne lâche qu'un objet à la fois.
export const DROPS = {
  radius: 14,
  friesChance: 0.15,
  burgerChance: 0.04,
  mayoChance: 0.03,
  samuraiChance: 0.03,
  friesVitamins: 20,
  // Le temps que chaque objet reste sur la place avant de disparaître.
  lastingTicks: {
    fries: 30 * TICKS_PER_SECOND,
    burger: 30 * TICKS_PER_SECOND,
    mayo: 30 * TICKS_PER_SECOND,
    samurai: 30 * TICKS_PER_SECOND,
  } satisfies Record<DropKind, number>,
  // Les dernières secondes d'un objet, pendant lesquelles il clignote.
  blinkingTicks: 5 * TICKS_PER_SECOND,
};

// Une partie qui dépasse ce rythme depuis son début est marquée comme trichée. Des bots qui ne peuvent pas mourir l'atteignent à peine.
export const SCORE_LIMIT = { highestPointsPerSecond: 25 };

// Triés par score : le diagnostic d'une partie est le dernier dont la limite est atteinte.
export const DIAGNOSIS_TIERS = [
  { minimumScore: 0, diagnosis: "Artères impeccables" },
  { minimumScore: 500, diagnosis: "Petit gras sous surveillance" },
  { minimumScore: 1200, diagnosis: "Sang légèrement mayonnaise" },
  { minimumScore: 2400, diagnosis: "Artères bien tartinées" },
  { minimumScore: 4500, diagnosis: "Appelez un cardiologue" },
];
