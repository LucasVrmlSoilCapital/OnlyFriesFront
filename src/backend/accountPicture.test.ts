import { ACCESSORY_IDS } from "../../supabase/functions/_shared/accountPicture";
import { ACCESSORY_GROUPS } from "../config/accessories";

describe("the accessories the backend knows", () => {
  test("they are those of the front, in the same order", () => {
    const frontAccessoryIds = ACCESSORY_GROUPS.flatMap(({ accessories }) => accessories.map(({ id }): string => id));

    expect(ACCESSORY_IDS).toEqual(frontAccessoryIds);
  });
});
