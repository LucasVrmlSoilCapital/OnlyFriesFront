import { render, screen, within } from "@testing-library/react";
import { ProfilePicture } from "./ProfilePicture";

describe("ProfilePicture", () => {
  test("each chosen accessory is drawn, the background under the head and the others over it", () => {
    render(<ProfilePicture accessoryIds={["crown", "sunglasses", "moustache", "red-background"]} label="Camille" />);

    const picture = screen.getByRole("img", { name: "Camille" });
    const layers = within(picture).getAllByTestId(/^layer-/).map((layer) => layer.dataset.testid);
    expect(layers).toEqual(["layer-red-background", "layer-head", "layer-sunglasses", "layer-moustache", "layer-crown"]);
  });
});
