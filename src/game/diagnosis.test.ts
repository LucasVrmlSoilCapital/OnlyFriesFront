import { DIAGNOSIS_TIERS } from "./config";
import { getDiagnosisTier } from "./diagnosis";

describe("getDiagnosisTier", () => {
  test("a score of zero gets the lowest diagnosis", () => {
    expect(getDiagnosisTier(0)).toBe("tier1");
  });

  test("a huge score gets the highest diagnosis", () => {
    expect(getDiagnosisTier(1_000_000)).toBe("tier5");
  });

  test("a diagnosis starts at its score limit and not before", () => {
    const [, second] = DIAGNOSIS_TIERS;

    expect(getDiagnosisTier(second.minimumScore - 1)).toBe("tier1");
    expect(getDiagnosisTier(second.minimumScore)).toBe(second.tier);
  });

  test("the diagnoses start at 0, 500, 1200, 2400 and 4500", () => {
    expect(getDiagnosisTier(499)).toBe("tier1");
    expect(getDiagnosisTier(500)).toBe("tier2");
    expect(getDiagnosisTier(1199)).toBe("tier2");
    expect(getDiagnosisTier(1200)).toBe("tier3");
    expect(getDiagnosisTier(2399)).toBe("tier3");
    expect(getDiagnosisTier(2400)).toBe("tier4");
    expect(getDiagnosisTier(4499)).toBe("tier4");
    expect(getDiagnosisTier(4500)).toBe("tier5");
  });

  // The simulated player's median scores over 200 games, rounded: 460 for a beginner, 1870 for a good one.
  test("a good game gets a higher diagnosis than a beginner's", () => {
    const tierRank = (score: number) => DIAGNOSIS_TIERS.findIndex(({ tier }) => tier === getDiagnosisTier(score));

    const beginnerRank = tierRank(460);
    const goodRank = tierRank(1870);

    expect(goodRank).toBeGreaterThan(beginnerRank);
  });

  test("there are at least five diagnoses, from the lowest score limit to the highest", () => {
    const limits = DIAGNOSIS_TIERS.map((tier) => tier.minimumScore);

    expect(DIAGNOSIS_TIERS.length).toBeGreaterThanOrEqual(5);
    expect(limits).toEqual([...limits].sort((one, other) => one - other));
  });
});
