import { lazy } from "react";

// Le code du jeu n'est chargé qu'à l'ouverture de sa fenêtre.
export const LazyGameWindow = lazy(() => import("./GameWindow").then((module) => ({ default: module.GameWindow })));
