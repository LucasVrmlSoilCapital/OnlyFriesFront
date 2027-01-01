import { BURGER, ENEMIES, KETCHUP, SPRINT, UPGRADES } from "./config";
import { nextRandom } from "./random";
import { GameState, StepResult, UpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "blast", "sprint", "bigPot", "salt", "doubleSauce", "pickle", "tartare", "piliPili"];

export const isAwaitingUpgrade = ({ isOver, upgradeOfferTicks }: GameState): boolean => !isOver && upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | undefined): GameState => {
  if (kind === undefined || !state.upgradeOffer.includes(kind)) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };
  const offeredBurgers = kind === "blast" ? UPGRADES.blast.offeredBurgers : 0;
  // Un pot qui rapetisse verse ce qu'il ne peut plus contenir.
  const shotsLeft = Math.min(state.player.shotsLeft, ketchupPotSize(upgrades));
  const player = { ...state.player, shotsLeft, burgerCount: state.player.burgerCount + offeredBurgers };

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
export const shotCooldownFactor = (multiShotLevel: number): number => 1 + multiShotLevel * UPGRADES.multiShot.addedCooldownShare;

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

/** Tire au sort les cartes de l'offre, sans doublon, parmi celles que le joueur peut encore prendre. */
const drawOffer = ({ upgrades, randomState }: GameState): { offer: UpgradeKind[]; randomState: number } => {
  const cardsLeft = UPGRADE_KINDS.filter((kind) => canChooseUpgrade(upgrades, kind));
  const offer: UpgradeKind[] = [];
  let nextRandomState = randomState;

  while (offer.length < UPGRADES.cardsPerOffer && cardsLeft.length > 0) {
    const roll = nextRandom(nextRandomState);
    nextRandomState = roll.randomState;
    const [card] = cardsLeft.splice(Math.floor(roll.value * cardsLeft.length), 1);
    offer.push(card);
  }

  return { offer, randomState: nextRandomState };
};

const canChooseUpgrade = (upgrades: GameState["upgrades"], kind: UpgradeKind): boolean => upgrades[kind] < UPGRADES.highestLevels[kind];
