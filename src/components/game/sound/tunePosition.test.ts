import { positionAfter, positionToPlay, TunePosition } from "./tunePosition";

describe("the place in the music", () => {
  test("a wave tune chosen in the middle of a bar waits for the bar line", () => {
    const position: TunePosition = { tune: "firstWaves", barIndex: 2, stepInBar: 15 };

    expect(positionToPlay(position, "laterWaves")).toEqual(position);
  });

  test("a chosen tune starts from its beginning on the bar line of the tune that plays", () => {
    const position: TunePosition = { tune: "firstWaves", barIndex: 3, stepInBar: 0 };

    expect(positionToPlay(position, "baron")).toEqual({ tune: "baron", barIndex: 0, stepInBar: 0 });
  });

  test("the tune that plays goes on over a bar line when it is chosen again", () => {
    const position: TunePosition = { tune: "baron", barIndex: 3, stepInBar: 0 };

    expect(positionToPlay(position, "baron")).toEqual(position);
  });

  test("a bar of three beats ends after twelve steps", () => {
    const lastStepOfBar: TunePosition = { tune: "baron", barIndex: 0, stepInBar: 11 };

    expect(positionAfter(lastStepOfBar)).toEqual({ tune: "baron", barIndex: 1, stepInBar: 0 });
  });

  test("a bar of four beats goes on after twelve steps", () => {
    const twelfthStep: TunePosition = { tune: "firstWaves", barIndex: 0, stepInBar: 11 };

    expect(positionAfter(twelfthStep)).toEqual({ tune: "firstWaves", barIndex: 0, stepInBar: 12 });
  });

  test("a tune starts again after its last bar", () => {
    const lastStepOfTune: TunePosition = { tune: "firstWaves", barIndex: 15, stepInBar: 15 };

    expect(positionAfter(lastStepOfTune)).toEqual({ tune: "firstWaves", barIndex: 0, stepInBar: 0 });
  });
});
