import { act, renderHook, waitFor } from "@testing-library/react";
import { useFriterie } from "./useFriterie";
import { getRestaurant } from "../api/restaurant";
import type { Mock } from "vitest";

vi.mock("../api/restaurant");

const restaurantNamed = (name: string, { isOnVacation }: { isOnVacation: boolean }) => ({
  name: { fr: name },
  days: [],
  off_times: [],
  isOnVacation,
  isTemporarilyClosed: false,
});

// An answer from Fritzy that the test gives when it wants.
const pendingAnswer = () => {
  let resolve: (restaurant: unknown) => void = () => {};
  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};

describe("useFriterie", () => {
  test("a late answer for a friterie no longer asked for is ignored", async () => {
    const firstFriterieAnswer = pendingAnswer();
    const secondFriterieAnswer = pendingAnswer();

    (getRestaurant as Mock)
      .mockReturnValueOnce(firstFriterieAnswer.promise)
      .mockReturnValueOnce(secondFriterieAnswer.promise);
    const { result, rerender } = renderHook((friterieId) => useFriterie(friterieId), { initialProps: "first-id" });
    rerender("second-id");

    await act(async () => secondFriterieAnswer.resolve(restaurantNamed("Chez Moustache", { isOnVacation: false })));
    await act(async () => firstFriterieAnswer.resolve(restaurantNamed("Passion Frites", { isOnVacation: true })));

    expect(result.current.friterieName).toBe("Chez Moustache");
  });

  test("the name and status of the previous friterie are forgotten while the next one loads", async () => {
    (getRestaurant as Mock)
      .mockResolvedValueOnce(restaurantNamed("Passion Frites", { isOnVacation: true }))
      .mockReturnValueOnce(new Promise(() => {}));
    const { result, rerender } = renderHook((friterieId) => useFriterie(friterieId), { initialProps: "first-id" });
    await waitFor(() => expect(result.current.friterieName).toBe("Passion Frites"));

    rerender("second-id");

    expect(result.current).toEqual({ friterieName: null, friterieStatus: null, isFriterieStatusLoading: true });
  });
});
