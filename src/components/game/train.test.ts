import { TICKS_PER_SECOND } from "../../game";
import { isTrainWhistling, trainHeadAt } from "./train";

const FRAMES_PER_MINUTE = 60 * TICKS_PER_SECOND;
const frames = Array.from({ length: 2 * FRAMES_PER_MINUTE }, (_, frame) => frame);

describe("the train behind the friterie", () => {
  test("passes from time to time, and is gone in between", () => {
    const passages = frames.filter((frame) => trainHeadAt(frame) !== null && trainHeadAt(frame - 1) === null);
    const framesWithTrain = frames.filter((frame) => trainHeadAt(frame) !== null);

    expect(passages.length).toBeGreaterThanOrEqual(3);
    expect(framesWithTrain.length).toBeLessThan(frames.length / 2);
  });

  test("moves along the line while it passes", () => {
    const passage = frames.find((frame) => trainHeadAt(frame) !== null) ?? 0;

    expect(trainHeadAt(passage + 60)).toBeLessThan(trainHeadAt(passage) ?? 0);
  });

  test("whistles once at each passage", () => {
    const passages = frames.filter((frame) => trainHeadAt(frame) !== null && trainHeadAt(frame - 1) === null);

    const whistles = frames.filter(isTrainWhistling);

    expect(whistles).toHaveLength(passages.length);
  });
});
