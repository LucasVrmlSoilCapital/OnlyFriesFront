import { render, screen } from "@testing-library/react";
import { ProfilePicture } from "./ProfilePicture";
import { drawnLayersOf } from "./testPictureLayers";

describe("ProfilePicture", () => {
  test("each chosen accessory is drawn, the background under the head and the others over it", () => {
    render(<ProfilePicture accessoryIds={["crown", "sunglasses", "moustache", "red-background"]} label="Camille" />);

    const picture = screen.getByRole("img", { name: "Camille" });
    expect(drawnLayersOf(picture)).toEqual(["layer-red-background", "layer-head", "layer-sunglasses", "layer-moustache", "layer-crown"]);
  });
});
