import { closeSession, createSession, reopenSession } from "./sessions";
import { supabase } from "./supabase";
import type { Mock } from "vitest";

vi.mock("./supabase", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

describe("createSession", () => {
  test("the backend is asked for a session with the chosen friterie", async () => {
    (supabase.functions.invoke as Mock).mockResolvedValue({ data: {}, error: null });

    await createSession({
      iban: "BE68539007547034",
      beneficiaryName: "Ada Lovelace",
      isPaidByCompany: false,
      friterieId: "moustache-id",
    });

    expect(supabase.functions.invoke).toHaveBeenCalledWith("create_session", {
      body: {
        iban: "BE68539007547034",
        beneficiary_name: "Ada Lovelace",
        is_paid_by_company: false,
        friterie_id: "moustache-id",
      },
    });
  });
});

describe("closeSession", () => {
  test("the backend is asked to close the given session", async () => {
    (supabase.functions.invoke as Mock).mockResolvedValue({ data: {}, error: null });

    await closeSession("OPEN01");

    expect(supabase.functions.invoke).toHaveBeenCalledWith("set_session_is_closed", {
      body: { code: "OPEN01", is_closed: true },
    });
  });

  test("a closing the backend refuses is reported as a failure", async () => {
    (supabase.functions.invoke as Mock).mockResolvedValue({ data: null, error: { message: "refused" } });

    await expect(closeSession("OPEN01")).rejects.toThrow("Error closing session: refused");
  });
});

describe("reopenSession", () => {
  test("the backend is asked to reopen the given session", async () => {
    (supabase.functions.invoke as Mock).mockResolvedValue({ data: {}, error: null });

    await reopenSession("OPEN01");

    expect(supabase.functions.invoke).toHaveBeenCalledWith("set_session_is_closed", {
      body: { code: "OPEN01", is_closed: false },
    });
  });

  test("a reopening the backend refuses is reported as a failure", async () => {
    (supabase.functions.invoke as Mock).mockResolvedValue({ data: null, error: { message: "refused" } });

    await expect(reopenSession("OPEN01")).rejects.toThrow("Error reopening session: refused");
  });
});
