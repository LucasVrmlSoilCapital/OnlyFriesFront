import { formatPrice } from "./formatPrice";

describe("formatPrice", () => {
  test("a price is written the French way, with a comma, two decimals and the euro sign after", () => {
    const writtenPrice = formatPrice(22.4);

    // Un espace insécable sépare le montant du signe euro.
    expect(writtenPrice).toBe("22,40\u00a0€");
  });
});
