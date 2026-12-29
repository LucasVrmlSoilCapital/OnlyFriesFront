import { DIAGNOSIS_TIERS } from "./config";

export const getDiagnosis = (score: number): string => {
  const reachedTiers = DIAGNOSIS_TIERS.filter((tier) => score >= tier.minimumScore);

  return reachedTiers[reachedTiers.length - 1].diagnosis;
};
