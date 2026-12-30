import { ONION_CLOUD } from "./config";
import { lostLayersOf } from "./layers";
import { StepResult, GameState } from "./state";
import { tickDown } from "./tickDown";

export const dissipateOnionClouds = (state: GameState): StepResult => {
  const onionClouds = state.onionClouds
    .map((cloud) => ({ ...cloud, ticksLeft: tickDown(cloud.ticksLeft) }))
    .filter((cloud) => cloud.ticksLeft > 0);

  return { state: { ...state, onionClouds }, events: [] };
};

/** Un oignon qui a perdu une couche pendant ce tick laisse un nuage là où il se tient. */
export const releaseOnionClouds = (state: GameState): StepResult => {
  const peeled = state.enemies.filter((enemy) => lostLayersOf(enemy) > enemy.lostLayersWithCloud);
  const clouds = peeled.map(({ position }, index) => ({ id: state.nextId + index, position, ticksLeft: ONION_CLOUD.ticks }));
  const enemies = state.enemies.map((enemy) => ({ ...enemy, lostLayersWithCloud: lostLayersOf(enemy) }));

  return {
    state: { ...state, nextId: state.nextId + clouds.length, enemies, onionClouds: [...state.onionClouds, ...clouds] },
    events: [],
  };
};
