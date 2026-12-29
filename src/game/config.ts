import { EnemyKind, EnemySpec, Gun, Prop } from "./state";

// Les distances sont en unités de la carte, les durées en ticks et les vitesses en unités par tick.
export const TICKS_PER_SECOND = 60;

const PROPS: Prop[] = [
  { kind: "barrel", position: { x: 300, y: 300 }, radius: 40 },
  { kind: "barrel", position: { x: 700, y: 700 }, radius: 40 },
  { kind: "table", position: { x: 720, y: 280 }, radius: 60 },
  { kind: "table", position: { x: 280, y: 720 }, radius: 60 },
];

export const MAP = { width: 1000, height: 1000, props: PROPS };

export const PLAYER = { radius: 20, speed: 4, startingBurgers: 2, protectionTicks: 60 };

// La barre de vitamines se remplit à chaque coup : pleine, la mascotte est en bonne santé et a perdu.
export const VITAMINS = { full: 100 };

export const KETCHUP = { speed: 12, radius: 6, damage: 1, cooldownTicks: 12 };

export const BURGER = { flightTicks: 40, blastRadius: 120, damage: 4, cooldownTicks: 30 };

export const BOOSTS = {
  // Une flaque de mayonnaise sous les pieds des légumes : ils pataugent.
  mayo: { ticks: 8 * TICKS_PER_SECOND, enemySpeedFactor: 0.4 },
  // La sauce samouraï met le feu au pot : il tire en rafale.
  samurai: { ticks: 8 * TICKS_PER_SECOND, cooldownTicks: 5 },
};

export const CORN_GUN: Gun = { keptDistance: 260, tolerance: 20, range: 400, cooldownTicks: 120 };

export const ENEMIES: Record<EnemyKind, EnemySpec> = {
  broccoli: { radius: 28, health: 6, speed: 1, contactDamage: 25, points: 30, gun: null },
  carrot: { radius: 16, health: 2, speed: 2.5, contactDamage: 10, points: 10, gun: null },
  corn: { radius: 20, health: 3, speed: 1.5, contactDamage: 10, points: 20, gun: CORN_GUN },
};

export const CORN_KERNEL = { speed: 5, radius: 7, damage: 12 };

export const WAVES = {
  pauseTicks: 3 * TICKS_PER_SECOND,
  minimumSpawnDistance: 250,
  // Nombre d'ennemis d'un type à sa première vague, puis ce que chaque vague suivante ajoute.
  enemies: {
    carrot: { firstWave: 1, count: 4, addedPerWave: 2 },
    broccoli: { firstWave: 2, count: 1, addedPerWave: 1 },
    corn: { firstWave: 3, count: 1, addedPerWave: 1 },
  },
};

// Les chances sont entre 0 et 1 pour un ennemi battu, qui ne lâche qu'un objet à la fois.
export const DROPS = {
  radius: 14,
  friesChance: 0.15,
  burgerChance: 0.04,
  mayoChance: 0.03,
  samuraiChance: 0.03,
  friesVitamins: 20,
};

// Triés par score : le diagnostic d'une partie est le dernier dont la limite est atteinte.
export const DIAGNOSIS_TIERS = [
  { minimumScore: 0, diagnosis: "Artères impeccables" },
  { minimumScore: 200, diagnosis: "Petit gras sous surveillance" },
  { minimumScore: 600, diagnosis: "Sang légèrement mayonnaise" },
  { minimumScore: 1200, diagnosis: "Artères bien tartinées" },
  { minimumScore: 2500, diagnosis: "Appelez un cardiologue" },
];
