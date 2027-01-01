import { i18n } from "../i18n";
import { formatPrice } from "./formatPrice";

describe("formatPrice", () => {
  test("in English, a price has the euro sign first and a dot before two decimals", () => {
    const writtenPrice = formatPrice(22.4);

    expect(writtenPrice).toBe("€22.40");
  });

  test("in French, a price has a comma before two decimals and the euro sign after", () => {
    i18n.changeLanguage("fr");

    const writtenPrice = formatPrice(22.4);

    // A non-breaking space separates the amount from the euro sign.
    expect(writtenPrice).toBe("22,40\u00a0€");
  });
});
