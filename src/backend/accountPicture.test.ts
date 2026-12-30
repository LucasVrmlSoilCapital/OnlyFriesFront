import { ACCESSORY_IDS, accountAccessoryIdsOf } from "../../supabase/functions/_shared/accountPicture";
import { ACCESSORY_GROUPS } from "../config/accessories";

describe("the accessories the backend knows", () => {
  test("they are those of the front, in the same order", () => {
    const frontAccessoryIds = ACCESSORY_GROUPS.flatMap(({ accessories }) => accessories.map(({ id }): string => id));

    expect(ACCESSORY_IDS).toEqual(frontAccessoryIds);
  });
});

describe("the accessories of an account", () => {
  test("only those of the fixed set are given, once each and in the order of the set", () => {
    const metadata = { picture_accessories: ["moustache", "top-hat", 12, "crown", "moustache"] };

    expect(accountAccessoryIdsOf(metadata)).toEqual(["crown", "moustache"]);
  });

  test("a value that is not a list gives no accessory", () => {
    expect(accountAccessoryIdsOf({ picture_accessories: "crown" })).toEqual([]);
    expect(accountAccessoryIdsOf({})).toEqual([]);
    expect(accountAccessoryIdsOf(undefined)).toEqual([]);
  });
});
