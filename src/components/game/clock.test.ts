import { createClock } from "./clock";

const ticksOverOneSecond = (framesPerSecond: number) => {
  const clock = createClock();
  let ticks = 0;

  for (let frame = 0; frame <= framesPerSecond; frame++) {
    ticks += clock.ticksAt((frame * 1000) / framesPerSecond);
  }

  return ticks;
};

describe("game clock", () => {
  test("a second of play is 60 ticks, on a slow screen as on a fast one", () => {
    expect(ticksOverOneSecond(30)).toBe(60);
    expect(ticksOverOneSecond(60)).toBe(60);
    expect(ticksOverOneSecond(144)).toBe(60);
  });

  test("the time spent paused is not caught up", () => {
    const clock = createClock();
    clock.ticksAt(0);
    clock.ticksAt(100);

    clock.pause();
    const ticksOnReturn = clock.ticksAt(60_000);

    expect(ticksOnReturn).toBe(0);
    expect(clock.ticksAt(60_100)).toBe(6);
  });

  test("a long freeze is caught up for a quarter of a second only", () => {
    const clock = createClock();
    clock.ticksAt(0);

    expect(clock.ticksAt(5000)).toBe(15);
  });
});
