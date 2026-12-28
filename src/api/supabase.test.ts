import { createClient } from "@supabase/supabase-js";

jest.mock("@supabase/supabase-js", () => ({ createClient: jest.fn() }));

describe("Supabase client", () => {
  test("the login and the API calls share one Supabase client", () => {
    require("../contexts/AuthContext");
    require("./auth");

    expect(createClient).toHaveBeenCalledTimes(1);
  });

  test("the client is created with the publishable key", () => {
    process.env.REACT_APP_SUPABASE_URL = "https://project.supabase.test";
    process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY = "publishable-key";
    process.env.REACT_APP_SUPABASE_ANON_KEY = "anon-key";
    jest.resetModules();
    const { createClient } = require("@supabase/supabase-js");

    require("./supabase");

    expect(createClient).toHaveBeenCalledWith(
      "https://project.supabase.test",
      "publishable-key"
    );
  });
});
