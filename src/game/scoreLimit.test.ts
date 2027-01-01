import { HIGHEST_POINTS_PER_SECOND } from "../../supabase/functions/_shared/gameScoreRules";
import { SCORE_LIMIT } from "./config";

describe("score limit", () => {
  test("the backend allows as many points per second as the settings of the game", () => {
    expect(HIGHEST_POINTS_PER_SECOND).toBe(SCORE_LIMIT.highestPointsPerSecond);
  });
});
