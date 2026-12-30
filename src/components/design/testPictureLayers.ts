import { within } from "@testing-library/react";

/** Les calques d'une image de profil dessinée dans l'élément, dans l'ordre où ils sont dessinés. */
export const drawnLayersOf = (element: HTMLElement) =>
  within(element)
    .getAllByTestId(/^layer-/)
    .map((layer) => layer.dataset.testid);

/** Le rond de l'image de profil dessinée dans l'élément. */
export const pictureOf = (element: HTMLElement) => within(element).getByTestId("layer-head").closest("span");
