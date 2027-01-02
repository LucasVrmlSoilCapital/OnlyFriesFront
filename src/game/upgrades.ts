import { BURGER, ENEMIES, KETCHUP, SPRINT, UPGRADES, WAVES } from "./config";
import { nextRandom } from "./random";
import { GameState, StepResult, UpgradeKind, WeaponKind, WeaponUpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "blast", "sprint", "bigPot", "salt", "doubleSauce", "pickle", "tartare", "piliPili", "picAFrites", "fricadelle", "fricadelleSpeciale", "forkPush"];

const WEAPON_KINDS: WeaponKind[] = ["picAFrites", "fricadelle"];

const WEAPON_OF_UPGRADE: Record<WeaponUpgradeKind, WeaponKind> = { fricadelleSpeciale: "fricadelle", forkPush: "picAFrites" };

// The cards that act on the ketchup pot or its squirts.
const POT_UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "bigPot", "salt"];

export const isWeapon = (kind: UpgradeKind): kind is WeaponKind => (WEAPON_KINDS as UpgradeKind[]).includes(kind);

const isWeaponUpgrade = (kind: UpgradeKind): kind is WeaponUpgradeKind => kind in WEAPON_OF_UPGRADE;

/** `null` while the mascot shoots ketchup. */
export const heldWeapon = (upgrades: GameState["upgrades"]): WeaponKind | null =>
  WEAPON_KINDS.find((kind) => upgrades[kind] > 0) ?? null;

/** The mascot who holds the fricadelle no longer has a pot. */
export const hasPot = (upgrades: GameState["upgrades"]): boolean => heldWeapon(upgrades) !== "fricadelle";

/** True for a pot card, which does nothing for a mascot with no pot. */
export const isIdleUpgrade = (kind: UpgradeKind, upgrades: GameState["upgrades"]): boolean =>
  !hasPot(upgrades) && POT_UPGRADE_KINDS.includes(kind);

export const isAwaitingUpgrade = ({ isOver, upgradeOfferTicks }: GameState): boolean => !isOver && upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | undefined): GameState => {
  if (kind === undefined || !state.upgradeOffer.includes(kind)) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };
  const offeredBurgers = kind === "blast" ? UPGRADES.blast.offeredBurgers : 0;
  // A pot that shrinks pours out what it can no longer hold.
  const shotsLeft = Math.min(state.player.shotsLeft, ketchupPotSize(upgrades));
  // The fricadelle taken in the middle of a reload stops it: with no pot, nothing refills.
  const reloadTicksLeft = hasPot(upgrades) ? state.player.reloadTicksLeft : 0;
  const player = { ...state.player, shotsLeft, reloadTicksLeft, burgerCount: state.player.burgerCount + offeredBurgers };

  return { ...state, player, upgrades, upgradeOfferTicks: null, upgradeOffer: [] };
};

/** Beating the last boss still standing earns the player an upgrade, offered a moment later. */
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

/** What the wait between two shots is multiplied by. */
export const shotCooldownFactor = (upgrades: GameState["upgrades"]): number => {
  const multiShotFactor = 1 + upgrades.multiShot * UPGRADES.multiShot.addedCooldownShare;
  const weaponFactor = heldWeapon(upgrades) === "picAFrites" ? UPGRADES.picAFrites.cooldownFactor : 1;

  const forkPushFactor = 1 + upgrades.forkPush * UPGRADES.forkPush.addedCooldownShare;

  return multiShotFactor * weaponFactor * forkPushFactor;
};

export const burgerBlastRadius = (blastLevel: number): number => BURGER.blastRadius + blastLevel * UPGRADES.blast.addedRadius;

/** The sprint time a full gauge holds. */
export const sprintRunTicks = (sprintLevel: number): number => SPRINT.runTicks + sprintLevel * UPGRADES.sprint.addedRunTicks;

/** The rest time that fills an empty gauge. */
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
 * Draws the cards of the offer, without duplicates, among those the player can still take. The offer that follows the
 * first boss always holds a weapon card, while the player has no weapon.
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
  // The weapon's slot is drawn too: it is not always card 1.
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
  // A weapon once taken stays: no other is offered.
  if (isWeapon(kind) && heldWeapon(upgrades) !== null) {
    return false;
  }

  if (isWeaponUpgrade(kind) && heldWeapon(upgrades) !== WEAPON_OF_UPGRADE[kind]) {
    return false;
  }

  return !isIdleUpgrade(kind, upgrades) && upgrades[kind] < UPGRADES.highestLevels[kind];
};
