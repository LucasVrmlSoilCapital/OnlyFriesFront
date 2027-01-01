import { i18n } from "../i18n";
import { formatDistance } from "./formatDistance";

describe("formatDistance", () => {
  test("in English, a distance has a dot before one decimal", () => {
    const writtenDistance = formatDistance(1.25);

    expect(writtenDistance).toBe("1.3 km");
  });

  test("in French, a distance has a comma before one decimal", () => {
    i18n.changeLanguage("fr");

    const writtenDistance = formatDistance(1.25);

    expect(writtenDistance).toBe("1,3 km");
  });
});
