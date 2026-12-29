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

  // Les scores médians du joueur simulé : 1108 pour un débutant, 2125 pour un moyen, 5973 pour un bon.
  test("only a good game reaches the highest diagnosis", () => {
    expect(getDiagnosis(1108)).toBe("Petit gras sous surveillance");
    expect(getDiagnosis(2125)).toBe("Sang légèrement mayonnaise");
    expect(getDiagnosis(5973)).toBe("Appelez un cardiologue");
  });

  test("there are at least five diagnoses, from the lowest score limit to the highest", () => {
    const limits = DIAGNOSIS_TIERS.map((tier) => tier.minimumScore);

    expect(DIAGNOSIS_TIERS.length).toBeGreaterThanOrEqual(5);
    expect(limits).toEqual([...limits].sort((one, other) => one - other));
  });
});
