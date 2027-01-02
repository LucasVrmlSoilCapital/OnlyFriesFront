import { SceneEvent } from "../scene";
import { SoundName } from "./gameAudio";

/** The sounds a tick asks for, each once: ten enemies hit make a single noise. */
export const soundsFor = (events: SceneEvent[]): SoundName[] => Array.from(new Set(events.flatMap(soundOf)));

const soundOf = (event: SceneEvent): SoundName[] => {
  switch (event.type) {
    case "shotFired":
      return event.shooter === "player" ? ["shot"] : [];
    case "forkThrown":
      return ["forkThrow"];
    case "enemyHit":
      return ["enemyHit"];
    case "playerHit":
      return ["playerHit"];
    case "explosion":
    case "bossLanded":
      return ["explosion"];
    case "onionCloudReleased":
      return ["onionCloudRelease"];
    case "onionCloudCaughtPlayer":
      return ["onionCloudCatch"];
    case "floretThrown":
      return ["floretThrow"];
    case "fireTrailLit":
      return ["fireTrail"];
    case "fireBallsThrown":
      return ["fireBalls"];
    case "shotBurst":
      return ["pop"];
    case "pickup":
      return ["pickup"];
    case "waveStart":
      return ["wave"];
    case "gameOver":
      return ["gameOver"];
    case "sprintStart":
      return ["sprint"];
    case "trainWhistle":
      return ["train"];
    default:
      return [];
  }
};
