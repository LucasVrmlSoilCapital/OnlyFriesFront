import { createClient } from "@supabase/supabase-js";

jest.mock("@supabase/supabase-js", () => ({ createClient: jest.fn() }));

describe("Supabase client", () => {
  test("the login and the API calls share one Supabase client", () => {
    require("../contexts/AuthContext");
    require("./auth");

    expect(createClient).toHaveBeenCalledTimes(1);
  });
});
