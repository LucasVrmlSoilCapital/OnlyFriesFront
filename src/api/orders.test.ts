import { getLastOrder, setItems, setOrderIsPaid } from "./orders";
import { PaidOrderLockedError } from "./paidOrderLockedError";
import { SessionClosedError } from "./sessionClosedError";
import { supabase } from "./supabase";

jest.mock("./supabase", () => ({ supabase: { functions: { invoke: jest.fn() } } }));

const refusedWithStatus = (status: number) => ({
  data: null,
  error: { message: "Edge Function returned a non-2xx status code", context: { status } },
});

describe("setItems", () => {
  test("a cart refused because the order is paid is told apart from other failures", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(409));

    await expect(setItems("OPEN01", [])).rejects.toThrow(PaidOrderLockedError);
  });

  test("a failed save for another reason is not reported as a paid order", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(500));

    await expect(setItems("OPEN01", [])).rejects.not.toThrow(PaidOrderLockedError);
  });

  test("a cart refused because the session is closed is told apart from other failures", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(423));

    await expect(setItems("OPEN01", [])).rejects.toThrow(SessionClosedError);
  });

  test("a failed save for another reason is not reported as a closed session", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(500));

    await expect(setItems("OPEN01", [])).rejects.not.toThrow(SessionClosedError);
  });
});

describe("setOrderIsPaid", () => {
  test("the backend is asked to mark the person's order in the given session as paid", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue({ data: {}, error: null });

    await setOrderIsPaid("OPEN01");

    expect(supabase.functions.invoke).toHaveBeenCalledWith("set_has_refund", { body: { code: "OPEN01" } });
  });

  test("a payment refused because the session is closed is told apart from other failures", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(423));

    await expect(setOrderIsPaid("OPEN01")).rejects.toThrow(SessionClosedError);
  });

  test("a payment that fails for another reason is not reported as a closed session", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(500));

    await expect(setOrderIsPaid("OPEN01")).rejects.not.toThrow(SessionClosedError);
  });
});

describe("getLastOrder", () => {
  test("the backend is asked for the person's last order at the friterie of the given session", async () => {
    const cornet = { uuid_fritzy: "cornet", name: "Grand cornet", number: 1, extras: [] };
    (supabase.functions.invoke as jest.Mock).mockResolvedValue({ data: { items: [cornet] }, error: null });

    const items = await getLastOrder("OPEN01");

    expect(supabase.functions.invoke).toHaveBeenCalledWith("get_last_order", { body: { code: "OPEN01" } });
    expect(items).toEqual([cornet]);
  });

  test("a function that fails or is not deployed is reported as a failure", async () => {
    (supabase.functions.invoke as jest.Mock).mockResolvedValue(refusedWithStatus(404));

    await expect(getLastOrder("OPEN01")).rejects.toThrow("Error reading the last order");
  });
});
