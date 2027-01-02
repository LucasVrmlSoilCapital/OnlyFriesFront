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

  test("the diagnoses start at 0, 500, 1200, 2400 and 4500", () => {
    expect(getDiagnosis(499)).toBe("Artères impeccables");
    expect(getDiagnosis(500)).toBe("Petit gras sous surveillance");
    expect(getDiagnosis(1199)).toBe("Petit gras sous surveillance");
    expect(getDiagnosis(1200)).toBe("Sang légèrement mayonnaise");
    expect(getDiagnosis(2399)).toBe("Sang légèrement mayonnaise");
    expect(getDiagnosis(2400)).toBe("Artères bien tartinées");
    expect(getDiagnosis(4499)).toBe("Artères bien tartinées");
    expect(getDiagnosis(4500)).toBe("Appelez un cardiologue");
  });

  // Les scores médians du joueur simulé sur 200 parties, arrondis : 460 pour un débutant, 1870 pour un bon.
  test("a good game gets a higher diagnosis than a beginner's", () => {
    const tierRank = (score: number) => DIAGNOSIS_TIERS.findIndex(({ diagnosis }) => diagnosis === getDiagnosis(score));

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
