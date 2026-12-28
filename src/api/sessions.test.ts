import { closeSession } from "./sessions";
import { supabase } from "./supabase";

jest.mock("./supabase", () => ({ supabase: { functions: { invoke: jest.fn() } } }));

describe("closeSession", () => {
  test("the backend is asked to close the given session", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue({ data: {}, error: null });

    await closeSession("OPEN01");

    expect(supabase.functions.invoke).toHaveBeenCalledWith("set_session_is_closed", {
      body: { code: "OPEN01", is_closed: true },
    });
  });

  test("a closing the backend refuses is reported as a failure", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue({ data: null, error: { message: "refused" } });

    await expect(closeSession("OPEN01")).rejects.toThrow("Error closing session: refused");
  });
});
