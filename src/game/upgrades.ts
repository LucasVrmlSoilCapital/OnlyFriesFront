import { BURGER, ENEMIES, KETCHUP, SPRINT, UPGRADES, WAVES } from "./config";
import { nextRandom } from "./random";
import { GameState, StepResult, UpgradeKind, WeaponKind, WeaponUpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "blast", "sprint", "bigPot", "salt", "doubleSauce", "pickle", "tartare", "piliPili", "picAFrites", "fricadelle", "fricadelleSpeciale", "forkPush"];

const WEAPON_KINDS: WeaponKind[] = ["picAFrites", "fricadelle"];

const WEAPON_OF_UPGRADE: Record<WeaponUpgradeKind, WeaponKind> = { fricadelleSpeciale: "fricadelle", forkPush: "picAFrites" };

// Les cartes qui agissent sur le pot de ketchup ou sur ses giclées.
const POT_UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "bigPot", "salt"];

export const isWeapon = (kind: UpgradeKind): kind is WeaponKind => (WEAPON_KINDS as UpgradeKind[]).includes(kind);

const isWeaponUpgrade = (kind: UpgradeKind): kind is WeaponUpgradeKind => kind in WEAPON_OF_UPGRADE;

/** `null` tant que la mascotte tire le ketchup. */
export const heldWeapon = (upgrades: GameState["upgrades"]): WeaponKind | null =>
  WEAPON_KINDS.find((kind) => upgrades[kind] > 0) ?? null;

/** La mascotte qui tient la fricadelle n'a plus de pot. */
export const hasPot = (upgrades: GameState["upgrades"]): boolean => heldWeapon(upgrades) !== "fricadelle";

/** Vrai pour une carte du pot, qui ne fait rien à une mascotte sans pot. */
export const isIdleUpgrade = (kind: UpgradeKind, upgrades: GameState["upgrades"]): boolean =>
  !hasPot(upgrades) && POT_UPGRADE_KINDS.includes(kind);

export const isAwaitingUpgrade = ({ isOver, upgradeOfferTicks }: GameState): boolean => !isOver && upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | undefined): GameState => {
  if (kind === undefined || !state.upgradeOffer.includes(kind)) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };
  const offeredBurgers = kind === "blast" ? UPGRADES.blast.offeredBurgers : 0;
  // Un pot qui rapetisse verse ce qu'il ne peut plus contenir.
  const shotsLeft = Math.min(state.player.shotsLeft, ketchupPotSize(upgrades));
  // La fricadelle prise en plein rechargement l'arrête : sans pot, rien ne se recharge.
  const reloadTicksLeft = hasPot(upgrades) ? state.player.reloadTicksLeft : 0;
  const player = { ...state.player, shotsLeft, reloadTicksLeft, burgerCount: state.player.burgerCount + offeredBurgers };

  return { ...state, player, upgrades, upgradeOfferTicks: null, upgradeOffer: [] };
};

/** Battre le dernier boss encore debout donne droit à une amélioration, proposée un moment plus tard. */
export const offerUpgrade = (state: GameState): StepResult => {
  const bosses = state.enemies.filter(({ kind }) => ENEMIES[kind].isBoss);
  const isLastBossDefeated = bosses.length > 0 && bosses.every(({ health }) => health <= 0);
  if (isLastBossDefeated) {
    const { offer, randomState } = drawOffer(state);
    if (offer.length > 0) {
      return { state: { ...state, randomState, upgradeOfferTicks: UPGRADES.offerDelayTicks, upgradeOffer: offer }, events: [] };
    }
  }
  if (state.upgradeOfferTicks === null) {
    return { state, events: [] };
  }

  return { state: { ...state, upgradeOfferTicks: tickDown(state.upgradeOfferTicks) }, events: [] };
};

export const hasPickle = ({ upgrades, player }: Pick<GameState, "upgrades" | "player">): boolean =>
  upgrades.pickle > 0 && player.pickleReturnTicks === 0;

export const ketchupPerShot = (multiShotLevel: number): number => 1 + multiShotLevel;

/** Ce par quoi l'attente entre deux tirs est multipliée. */
export const shotCooldownFactor = (upgrades: GameState["upgrades"]): number => {
  const multiShotFactor = 1 + upgrades.multiShot * UPGRADES.multiShot.addedCooldownShare;
  const weaponFactor = heldWeapon(upgrades) === "picAFrites" ? UPGRADES.picAFrites.cooldownFactor : 1;

  const forkPushFactor = 1 + upgrades.forkPush * UPGRADES.forkPush.addedCooldownShare;

  return multiShotFactor * weaponFactor * forkPushFactor;
};

export const burgerBlastRadius = (blastLevel: number): number => BURGER.blastRadius + blastLevel * UPGRADES.blast.addedRadius;

/** Le temps de course que tient une jauge pleine. */
export const sprintRunTicks = (sprintLevel: number): number => SPRINT.runTicks + sprintLevel * UPGRADES.sprint.addedRunTicks;

/** Le temps de repos qui remplit une jauge vide. */
export const sprintRefillTicks = (piliPiliLevel: number): number =>
  piliPiliLevel > 0 ? UPGRADES.piliPili.sprintRefillTicks : SPRINT.refillTicks;

export const ketchupPotSize = ({ bigPot, salt }: GameState["upgrades"]): number => {
  const potSize = bigPot > 0 ? UPGRADES.bigPot.potSize : KETCHUP.potSize;
  const lostShare = salt > 0 ? UPGRADES.salt.lostPotShare : 0;

  return potSize - Math.round(potSize * lostShare);
};

export const potReloadTicks = (bigPotLevel: number): number => (bigPotLevel > 0 ? UPGRADES.bigPot.reloadTicks : KETCHUP.reloadTicks);

export const ketchupShotDamage = (saltLevel: number): number => (saltLevel > 0 ? UPGRADES.salt.shotDamage : KETCHUP.damage);

/**
 * Tire au sort les cartes de l'offre, sans doublon, parmi celles que le joueur peut encore prendre. L'offre qui suit le
 * premier boss contient toujours une carte d'arme, tant que le joueur n'a pas d'arme.
 */
const drawOffer = ({ upgrades, randomState, waveNumber }: GameState): { offer: UpgradeKind[]; randomState: number } => {
  const cardsLeft = UPGRADE_KINDS.filter((kind) => canChooseUpgrade(upgrades, kind));
  const isFirstBossWave = waveNumber === WAVES.boss.everyWaves;
  if (isFirstBossWave) {
    return drawOfferWithOneWeapon(cardsLeft, randomState);
  }

  const { cards, randomState: nextRandomState } = drawCards(cardsLeft, UPGRADES.cardsPerOffer, randomState);

  return { offer: cards, randomState: nextRandomState };
};

const drawOfferWithOneWeapon = (cardsLeft: UpgradeKind[], randomState: number): { offer: UpgradeKind[]; randomState: number } => {
  const weaponDraw = drawCards(cardsLeft.filter(isWeapon), 1, randomState);
  const otherCards = cardsLeft.filter((kind) => !isWeapon(kind));
  const otherCardsDraw = drawCards(otherCards, UPGRADES.cardsPerOffer - weaponDraw.cards.length, weaponDraw.randomState);
  // La place de l'arme est tirée aussi : elle n'est pas toujours la carte 1.
  const roll = nextRandom(otherCardsDraw.randomState);
  const weaponPlace = Math.floor(roll.value * (otherCardsDraw.cards.length + 1));
  const offer = [...otherCardsDraw.cards.slice(0, weaponPlace), ...weaponDraw.cards, ...otherCardsDraw.cards.slice(weaponPlace)];

  return { offer, randomState: roll.randomState };
};

const drawCards = (pool: UpgradeKind[], count: number, randomState: number): { cards: UpgradeKind[]; randomState: number } => {
  const cardsLeft = [...pool];
  const cards: UpgradeKind[] = [];
  let nextRandomState = randomState;

  while (cards.length < count && cardsLeft.length > 0) {
    const roll = nextRandom(nextRandomState);
    nextRandomState = roll.randomState;
    const [card] = cardsLeft.splice(Math.floor(roll.value * cardsLeft.length), 1);
    cards.push(card);
  }

  return { cards, randomState: nextRandomState };
};

const canChooseUpgrade = (upgrades: GameState["upgrades"], kind: UpgradeKind): boolean => {
  // Une arme prise reste : aucune autre n'est proposée.
  if (isWeapon(kind) && heldWeapon(upgrades) !== null) {
    return false;
  }

  if (isWeaponUpgrade(kind) && heldWeapon(upgrades) !== WEAPON_OF_UPGRADE[kind]) {
    return false;
  }

  return !isIdleUpgrade(kind, upgrades) && upgrades[kind] < UPGRADES.highestLevels[kind];
};
