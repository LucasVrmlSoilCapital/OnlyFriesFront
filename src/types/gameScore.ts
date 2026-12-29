export interface ScoreLine {
  rank: number;
  name: string | null;
  score: number;
  isMe: boolean;
}

export interface Scoreboards {
  session: ScoreLine[];
  allTime: ScoreLine[];
}
