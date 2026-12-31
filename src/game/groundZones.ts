import { PLAYER } from "./config";
import { circlesTouch } from "./geometry";
import { GroundZone, Point } from "./state";
import { tickDown } from "./tickDown";

/** Vrai quand la mascotte touche l'une de ces zones, qui ont toutes le rayon `radius`. */
export const isTouchingZone = (player: Point, zones: GroundZone[], radius: number): boolean =>
  zones.some(({ position }) => circlesTouch({ position: player, radius: PLAYER.radius }, { position, radius }));

/** Les zones un tick plus tard, sans celles dont le temps est fini. */
export const wearOffZones = <Zone extends GroundZone>(zones: Zone[]): Zone[] =>
  zones.map((zone) => ({ ...zone, ticksLeft: tickDown(zone.ticksLeft) })).filter((zone) => zone.ticksLeft > 0);
