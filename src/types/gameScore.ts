export interface ScoreLine {
  rank: number;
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
