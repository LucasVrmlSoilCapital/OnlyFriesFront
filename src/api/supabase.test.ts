import { createClient } from "@supabase/supabase-js";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

describe("Supabase client", () => {
  test("the login and the API calls share one Supabase client", async () => {
    await import("../contexts/AuthContext");
    await import("./auth");

    expect(createClient).toHaveBeenCalledTimes(1);
  });

  test("the client is created with the publishable key", async () => {
    vi.stubEnv("REACT_APP_SUPABASE_URL", "https://project.supabase.test");
    vi.stubEnv("REACT_APP_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
    vi.stubEnv("REACT_APP_SUPABASE_ANON_KEY", "anon-key");
    vi.resetModules();
    const { createClient } = await import("@supabase/supabase-js");

    await import("./supabase");

    expect(createClient).toHaveBeenCalledWith(
      "https://project.supabase.test",
      "publishable-key"
    );
  });
});
