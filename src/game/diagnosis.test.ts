import { DIAGNOSIS_TIERS } from "./config";
import { getDiagnosis } from "./diagnosis";

describe("getDiagnosis", () => {
  test("a score of zero gets the lowest diagnosis", () => {
    expect(getDiagnosis(0)).toBe("Artères impeccables");
  });

  test("a huge score gets the highest diagnosis", () => {
    expect(getDiagnosis(1_000_000)).toBe("Appelez un cardiologue");
  });

  test("a diagnosis starts at its score limit and not before", () => {
    const [, second] = DIAGNOSIS_TIERS;

    expect(getDiagnosis(second.minimumScore - 1)).toBe("Artères impeccables");
    expect(getDiagnosis(second.minimumScore)).toBe(second.diagnosis);
  });

  test("there are at least five diagnoses, from the lowest score limit to the highest", () => {
    const limits = DIAGNOSIS_TIERS.map((tier) => tier.minimumScore);

    expect(DIAGNOSIS_TIERS.length).toBeGreaterThanOrEqual(5);
    expect(limits).toEqual([...limits].sort((one, other) => one - other));
  });
});
