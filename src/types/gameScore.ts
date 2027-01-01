export interface ScoreLine {
  // `null` for another person's cheated game: it takes no rank.
  rank: number | null;
  name: string | null;
  accessoryIds: string[];
  score: number;
  isMe: boolean;
}

export interface Scoreboards {
  // `null` for a game played outside a session.
  session: ScoreLine[] | null;
  allTime: ScoreLine[];
}
