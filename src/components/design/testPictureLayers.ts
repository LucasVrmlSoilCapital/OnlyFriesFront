import { within } from "@testing-library/react";

/** The layers of a profile picture drawn in the element, in the order they are drawn. */
export const drawnLayersOf = (element: HTMLElement) =>
  within(element)
    .getAllByTestId(/^layer-/)
    .map((layer) => layer.dataset.testid);

/** The circle of the profile picture drawn in the element. */
export const pictureOf = (element: HTMLElement) => within(element).getByTestId("layer-head").closest("span");
