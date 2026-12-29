import { ENEMIES, MAP } from "./config";
import { createGame } from "./createGame";
import { distanceBetween } from "./geometry";
import { Prop } from "./state";

const COVER_REACH = 400;
const SAMPLE_STEP = 100;
// Le boss est le plus gros : il passe partout où il reste deux fois son rayon.
const BOSS_WIDTH = 2 * ENEMIES.sprout.radius;

const columnOfPlaces = (x: number) =>
  Array.from({ length: MAP.height / SAMPLE_STEP + 1 }, (_, row) => ({ x, y: row * SAMPLE_STEP }));

const places = Array.from({ length: MAP.width / SAMPLE_STEP + 1 }, (_, column) => columnOfPlaces(column * SAMPLE_STEP)).flat();

const propsTooCloseTo = (prop: Prop, others: Prop[]) =>
  others.filter((other) => distanceBetween(prop.position, other.position) - prop.radius - other.radius < BOSS_WIDTH);

describe("the map", () => {
  test("the map measures 2000 by 2000 units", () => {
    expect([MAP.width, MAP.height]).toEqual([2000, 2000]);
  });

  test("a prop is within reach wherever the mascot stands", () => {
    const farFromCover = places.filter((place) =>
      MAP.props.every((prop) => distanceBetween(place, prop.position) - prop.radius > COVER_REACH),
    );

    expect(farFromCover).toEqual([]);
  });

  test("props of at least five kinds are spread on the map", () => {
    expect(new Set(MAP.props.map((prop) => prop.kind)).size).toBeGreaterThanOrEqual(5);
  });

  test("the boss can pass between any two props", () => {
    const tooCloseProps = MAP.props.flatMap((prop, index) => propsTooCloseTo(prop, MAP.props.slice(index + 1)));

    expect(tooCloseProps).toEqual([]);
  });

  test("the boss can pass between a prop and the edge of the map", () => {
    const againstTheEdge = MAP.props.filter(({ position: { x, y }, radius }) =>
      [x, y, MAP.width - x, MAP.height - y].some((toEdge) => toEdge - radius < BOSS_WIDTH),
    );

    expect(againstTheEdge).toEqual([]);
  });

  test("no prop stands where the game starts", () => {
    const start = createGame(1).player.position;

    const nearest = Math.min(...MAP.props.map((prop) => distanceBetween(start, prop.position) - prop.radius));

    expect(nearest).toBeGreaterThanOrEqual(BOSS_WIDTH);
  });
});
