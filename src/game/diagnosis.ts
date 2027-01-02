import { DIAGNOSIS_TIERS } from "./config";

export const getDiagnosisTier = (score: number): (typeof DIAGNOSIS_TIERS)[number]["tier"] => {
  const reachedTiers = DIAGNOSIS_TIERS.filter((tier) => score >= tier.minimumScore);

  return reachedTiers[reachedTiers.length - 1].tier;
};
