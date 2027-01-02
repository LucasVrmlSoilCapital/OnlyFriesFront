import { EnemyKind } from "../../../game";
import { badgeDrawings } from "./arrowBadge";
import { trainDrawings } from "./railway";
import { sceneryDrawings } from "./scenery";
import { KeptDrawing } from "./spriteCache";
import { walkingVegetableDrawings } from "./vegetables";

// The rank of each vegetable in the order a game first shows them.
const FIRST_SHOWN_RANKS: Record<EnemyKind, number> = {
  carrot: 0,
  broccoli: 1,
  broccoliTwoFlorets: 2,
  broccoliCrownOnly: 3,
  broccoliStalk: 4,
  corn: 5,
  tomato: 6,
  sprout: 7,
  peapod: 8,
  pea: 9,
  chili: 10,
  onion: 11,
  endive: 12,
  endiveHeart: 13,
  mushroom: 14,
  garlic: 15,
};

/**
 * The kept drawings to make before the game, the soonest needed first: the live scenery, one pose of each vegetable,
 * then for each vegetable the rest of the walk and the badge. Those of shots and puddles, which come with
 * upgrades and bosses, are drawn when they first appear.
 */
export const drawingsToPaintAhead = (): KeptDrawing[] => {
  const kinds = (Object.keys(FIRST_SHOWN_RANKS) as EnemyKind[]).sort((one, other) => FIRST_SHOWN_RANKS[one] - FIRST_SHOWN_RANKS[other]);
  const walksByKind = kinds.map((kind) => ({ kind, walk: walkingVegetableDrawings(kind) }));
  const firstPoses = walksByKind.map(({ walk: [firstPose] }) => firstPose);
  const otherPosesAndBadges = walksByKind.flatMap(otherPosesAndBadgeOf);

  return [...sceneryDrawings(), ...trainDrawings(), ...firstPoses, ...otherPosesAndBadges];
};

const otherPosesAndBadgeOf = ({ kind, walk }: { kind: EnemyKind; walk: KeptDrawing[] }): KeptDrawing[] => [...walk.slice(1), ...badgeDrawings(kind)];
