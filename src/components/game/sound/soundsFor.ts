import { GameEvent } from "../../../game";
import { SoundName } from "./gameAudio";

/** Les sons qu'un tick demande, chacun une fois : dix ennemis touchés font un seul bruit. */
export const soundsFor = (events: GameEvent[]): SoundName[] => Array.from(new Set(events.flatMap(soundOf)));

const soundOf = (event: GameEvent): SoundName[] => {
  switch (event.type) {
    case "shotFired":
      return event.shooter === "player" ? ["shot"] : [];
    case "enemyHit":
      return ["enemyHit"];
    case "playerHit":
      return ["playerHit"];
    case "explosion":
      return ["explosion"];
    case "pickup":
      return ["pickup"];
    case "waveStart":
      return ["wave"];
    case "gameOver":
      return ["gameOver"];
    default:
      return [];
  }
};
