import { SceneEvent } from "../scene";
import { SoundName } from "./gameAudio";

/** Les sons qu'un tick demande, chacun une fois : dix ennemis touchés font un seul bruit. */
export const soundsFor = (events: SceneEvent[]): SoundName[] => Array.from(new Set(events.flatMap(soundOf)));

const soundOf = (event: SceneEvent): SoundName[] => {
  switch (event.type) {
    case "shotFired":
      return event.shooter === "player" ? ["shot"] : [];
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
    case "fireBlastLit":
      return ["fireBlast"];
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
