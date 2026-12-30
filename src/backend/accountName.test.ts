import { accountNameOf, scoreboardNameOf } from "../../supabase/functions/_shared/accountName";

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

  test("a nickname or the start of an email longer than 24 characters is cut at 24", () => {
    const withFullName = { email: "ada@example.com", user_metadata: { full_name: " Augusta Ada King, Countess of Lovelace " } };
    const withEmailOnly = { email: "augusta.ada.king.lovelace@example.com" };

    expect(scoreboardNameOf(withFullName)).toBe("Augusta Ada King, Counte");
    expect(scoreboardNameOf(withEmailOnly)).toBe("augusta.ada.king.lovelac");
  });

  test("a person with neither name nor email has no name", () => {
    expect(scoreboardNameOf({ user_metadata: {} })).toBeNull();
  });
});

describe("the name of an account", () => {
  test("the name comes without the spaces around it", () => {
    expect(accountNameOf({ full_name: "  Ada  ", name: "Ada L." })).toBe("Ada");
  });

  test("a cut keeps an emoji of one code point whole and leaves no space at the end", () => {
    expect(accountNameOf({ full_name: "abcdefghijklmnopqrstuvw🍟z" })).toBe("abcdefghijklmnopqrstuvw🍟");
    expect(accountNameOf({ full_name: "abcdefghijklmnopqrstuvw xyz" })).toBe("abcdefghijklmnopqrstuvw");
  });

  test("a nickname of spaces only gives way to the other name of the account, trimmed and cut at 24 characters", () => {
    expect(accountNameOf({ full_name: "   ", name: " Grace Brewster Murray Hopper " })).toBe("Grace Brewster Murray Ho");
  });

  test("a value that is not a text gives no name", () => {
    expect(accountNameOf({ full_name: 12, name: { first: "Ada" } })).toBeNull();
    expect(accountNameOf(undefined)).toBeNull();
  });
});
