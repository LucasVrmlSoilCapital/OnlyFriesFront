// The sides of a volume set on the map.
import { toView } from "../projection";
import { polygon } from "./pen";

/** A rectangle of the map, `height` pixels above the ground. */
export const flatQuad = (fromX: number, toX: number, fromY: number, toY: number, height = 0) =>
  polygon([
    toView({ x: fromX, y: fromY }, height),
    toView({ x: toX, y: fromY }, height),
    toView({ x: toX, y: toY }, height),
    toView({ x: fromX, y: toY }, height),
  ]);

/** A wall side along the map's x axis: it faces down left. */
export const wallAlongX = (y: number, fromX: number, toX: number, bottom: number, top: number) =>
  polygon([toView({ x: fromX, y }, bottom), toView({ x: toX, y }, bottom), toView({ x: toX, y }, top), toView({ x: fromX, y }, top)]);

/** A wall side along the map's y axis: it faces down right. */
export const wallAlongY = (x: number, fromY: number, toY: number, bottom: number, top: number) =>
  polygon([toView({ x, y: fromY }, bottom), toView({ x, y: toY }, bottom), toView({ x, y: toY }, top), toView({ x, y: fromY }, top)]);
