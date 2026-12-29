import { isFriterieIdOrAbsent } from "../../supabase/functions/_shared/friterieId";

describe("the friterie asked for a new session", () => {
  test("an id of Fritzy is accepted", () => {
    expect(isFriterieIdOrAbsent("2a98bcca-aadd-4a51-85bb-4e257eca21ed")).toBe(true);
  });

  test("a front that asks for no friterie is accepted", () => {
    expect(isFriterieIdOrAbsent(undefined)).toBe(true);
    expect(isFriterieIdOrAbsent(null)).toBe(true);
  });

  test("a value that is not a UUID is refused", () => {
    expect(isFriterieIdOrAbsent("friterie-de-la-gare")).toBe(false);
    expect(isFriterieIdOrAbsent("2a98bcca-aadd-4a51-85bb-4e257eca21ed/../other")).toBe(false);
    expect(isFriterieIdOrAbsent("")).toBe(false);
    expect(isFriterieIdOrAbsent(12)).toBe(false);
  });
});
