// Les pans d'un volume posé sur la carte.
import { toView } from "../projection";
import { polygon } from "./pen";

/** Un rectangle de la carte, à `height` pixels au-dessus du sol. */
export const flatQuad = (fromX: number, toX: number, fromY: number, toY: number, height = 0) =>
  polygon([
    toView({ x: fromX, y: fromY }, height),
    toView({ x: toX, y: fromY }, height),
    toView({ x: toX, y: toY }, height),
    toView({ x: fromX, y: toY }, height),
  ]);

/** Un pan de mur le long de l'axe x de la carte : il regarde vers le bas à gauche. */
export const wallAlongX = (y: number, fromX: number, toX: number, bottom: number, top: number) =>
  polygon([toView({ x: fromX, y }, bottom), toView({ x: toX, y }, bottom), toView({ x: toX, y }, top), toView({ x: fromX, y }, top)]);

/** Un pan de mur le long de l'axe y de la carte : il regarde vers le bas à droite. */
export const wallAlongY = (x: number, fromY: number, toY: number, bottom: number, top: number) =>
  polygon([toView({ x, y: fromY }, bottom), toView({ x, y: toY }, bottom), toView({ x, y: toY }, top), toView({ x, y: fromY }, top)]);
