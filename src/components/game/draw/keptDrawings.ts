import { EnemyKind } from "../../../game";
import { badgeDrawings } from "./arrowBadge";
import { trainDrawings } from "./railway";
import { sceneryDrawings } from "./scenery";
import { KeptDrawing } from "./spriteCache";
import { walkingVegetableDrawings } from "./vegetables";

// Le rang de chaque légume dans l'ordre où une partie les montre pour la première fois.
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
 * Les dessins gardés à tracer avant la partie, le plus tôt utile d'abord : le décor vivant, une pose de chaque légume,
 * puis de chaque légume le reste de la marche et le médaillon. Ceux des tirs et des flaques, qui viennent avec les
 * améliorations et les boss, sont tracés à leur première apparition.
 */
export const drawingsToPaintAhead = (): KeptDrawing[] => {
  const kinds = (Object.keys(FIRST_SHOWN_RANKS) as EnemyKind[]).sort((one, other) => FIRST_SHOWN_RANKS[one] - FIRST_SHOWN_RANKS[other]);
  const walksByKind = kinds.map((kind) => ({ kind, walk: walkingVegetableDrawings(kind) }));
  const firstPoses = walksByKind.map(({ walk: [firstPose] }) => firstPose);
  const otherPosesAndBadges = walksByKind.flatMap(otherPosesAndBadgeOf);

  return [...sceneryDrawings(), ...trainDrawings(), ...firstPoses, ...otherPosesAndBadges];
};

const otherPosesAndBadgeOf = ({ kind, walk }: { kind: EnemyKind; walk: KeptDrawing[] }): KeptDrawing[] => [...walk.slice(1), ...badgeDrawings(kind)];
