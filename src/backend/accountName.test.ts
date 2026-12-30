import { scoreboardNameOf } from "../../supabase/functions/_shared/accountName";

describe("the name on a scoreboard", () => {
  test("a person with no name shows as the part of their email before the @", () => {
    const person = { email: "ada.lovelace@example.com", user_metadata: {} };

    expect(scoreboardNameOf(person)).toBe("ada.lovelace");
  });

  test("a person with a name shows with it, not with their email", () => {
    const withFullName = { email: "ada@example.com", user_metadata: { full_name: "Ada Lovelace", name: "Ada L." } };
    const withNameOnly = { email: "grace@example.com", user_metadata: { name: "Grace Hopper" } };

    expect(scoreboardNameOf(withFullName)).toBe("Ada Lovelace");
    expect(scoreboardNameOf(withNameOnly)).toBe("Grace Hopper");
  });

  test("a person with neither name nor email has no name", () => {
    expect(scoreboardNameOf({ user_metadata: {} })).toBeNull();
  });
});
