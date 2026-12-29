import { isInSight, sightCenter } from "../../game";
import { cameraOrigin, followMascot } from "./camera";
import { toView, VIEW } from "./projection";

const isOnScreen = ({ x, y }: { x: number; y: number }) => x >= 0 && x <= VIEW.width && y >= 0 && y <= VIEW.height;

const onScreenFrom = (camera: { x: number; y: number }, point: { x: number; y: number }) => {
  const origin = cameraOrigin(camera);
  const drawn = toView(point);

  return { x: drawn.x - origin.x, y: drawn.y - origin.y };
};

describe("the camera", () => {
  test("shows the mascot close to the middle of the screen away from the edges", () => {
    const mascot = { x: 900, y: 1200 };

    const { x, y } = onScreenFrom(mascot, mascot);

    expect(x).toBeCloseTo(VIEW.width / 2, 0);
    expect(Math.abs(y - VIEW.height / 2)).toBeLessThanOrEqual(60);
  });

  test("closes in on the mascot little by little", () => {
    const camera = { x: 1000, y: 1000 };
    const mascot = { x: 1400, y: 1000 };

    const next = followMascot(camera, mascot);

    expect(next.x).toBeGreaterThan(1000);
    expect(next.x).toBeLessThan(1100);
    expect(next.y).toBe(1000);
  });

  test("ends up on the mascot that stands still", () => {
    let camera = { x: 1000, y: 1000 };

    for (let tick = 0; tick < 120; tick++) {
      camera = followMascot(camera, { x: 1400, y: 800 });
    }

    expect(camera.x).toBeCloseTo(1400, 0);
    expect(camera.y).toBeCloseTo(800, 0);
  });

  test("stops before the edges of the map", () => {
    let camera = { x: 1000, y: 1000 };

    for (let tick = 0; tick < 200; tick++) {
      camera = followMascot(camera, { x: 20, y: 1980 });
    }

    expect(camera.x).toBeCloseTo(300, 0);
    expect(camera.y).toBeCloseTo(1700, 0);
  });

  test("keeps the mascot on screen in the four corners of the map", () => {
    const corners = [{ x: 20, y: 20 }, { x: 1980, y: 20 }, { x: 20, y: 1980 }, { x: 1980, y: 1980 }];

    const mascotsOnScreen = corners.map((corner) => onScreenFrom(sightCenter(corner), corner));

    expect(mascotsOnScreen.every(isOnScreen)).toBe(true);
  });

  // Les règles décident où arrivent les légumes : ce qu'elles disent hors de vue doit l'être à l'écran.
  test("shows nothing of what the rules call out of sight", () => {
    const mascots = [{ x: 20, y: 20 }, { x: 1000, y: 1000 }, { x: 1980, y: 600 }];
    const points = Array.from({ length: 41 * 41 }, (_, index) => ({ x: (index % 41) * 50, y: Math.floor(index / 41) * 50 }));

    const seenThoughHidden = mascots.flatMap((mascot) =>
      points.filter((point) => !isInSight(point, mascot) && isOnScreen(onScreenFrom(sightCenter(mascot), point))),
    );

    expect(seenThoughHidden).toEqual([]);
  });
});
