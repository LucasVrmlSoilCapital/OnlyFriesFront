export interface ScoreLine {
  // `null` pour la partie trichée d'une autre personne : elle ne prend aucune place.
  rank: number | null;
  name: string | null;
  accessoryIds: string[];
  score: number;
  isMe: boolean;
}

export interface Scoreboards {
  // `null` pour une partie jouée hors session.
  session: ScoreLine[] | null;
  allTime: ScoreLine[];
}
