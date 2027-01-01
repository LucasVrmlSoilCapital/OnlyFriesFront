import { getFullScoreboard, getSessionPodium, requestGameToken, sendGameScore } from "./gameScores";
import { ScoreRefusedError } from "./scoreRefusedError";
import { supabase } from "./supabase";
import type { Mock } from "vitest";

vi.mock("./supabase", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

const invoke = supabase.functions.invoke as Mock;

describe("requestGameToken", () => {
  test("the backend is asked to start a game of the session, and gives its token", async () => {
    invoke.mockResolvedValue({ data: { token: "token-1" }, error: null });

    await expect(requestGameToken("OPEN01")).resolves.toBe("token-1");

    expect(invoke).toHaveBeenCalledWith("start_game", { body: { code: "OPEN01" } });
  });

  test("without a session code, the backend is asked to start a game with no session", async () => {
    invoke.mockResolvedValue({ data: { token: "token-2" }, error: null });

    await expect(requestGameToken()).resolves.toBe("token-2");

    expect(invoke).toHaveBeenCalledWith("start_game", { body: {} });
  });

  test("a start that the backend answers with an error is a failure", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "not found" } });

    await expect(requestGameToken("OPEN01")).rejects.toThrow("Error starting the game: not found");
  });
});

describe("sendGameScore", () => {
  test("the score is sent with its token, and both scoreboards come back", async () => {
    invoke.mockResolvedValue({
      data: {
        session_top: [{ rank: 1, name: "Ada Lovelace", score: 840, is_me: true }],
        all_time_top: [{ rank: 1, name: "grace@example.com", score: 2000, is_me: false }],
      },
      error: null,
    });

    const scoreboards = await sendGameScore({ token: "token-1", score: 840, wave: 4 });

    expect(invoke).toHaveBeenCalledWith("end_game", { body: { token: "token-1", score: 840, wave: 4 } });
    expect(scoreboards).toEqual({
      session: [{ rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true }],
      allTime: [{ rank: 1, name: "grace@example.com", accessoryIds: [], score: 2000, isMe: false }],
    });
  });

  test("the score of a game with no session comes back with the all-time scoreboard alone", async () => {
    invoke.mockResolvedValue({
      data: { session_top: null, all_time_top: [{ rank: 1, name: "Ada Lovelace", score: 840, is_me: true }] },
      error: null,
    });

    const scoreboards = await sendGameScore({ token: "token-2", score: 840, wave: 4 });

    expect(scoreboards).toEqual({
      session: null,
      allTime: [{ rank: 1, name: "Ada Lovelace", accessoryIds: [], score: 840, isMe: true }],
    });
  });

  test("a score the backend refuses is told apart from a failure", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "refused", context: { status: 422 } } });

    await expect(sendGameScore({ token: "token-1", score: 840, wave: 4 })).rejects.toThrow(ScoreRefusedError);
  });

  test("any other error is a failure", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "boom", context: { status: 500 } } });

    await expect(sendGameScore({ token: "token-1", score: 840, wave: 4 })).rejects.toThrow("Error ending the game: boom");
  });
});

describe("getSessionPodium", () => {
  test("the backend is asked for the podium of the session, and gives its lines", async () => {
    invoke.mockResolvedValue({
      data: { podium: [{ rank: 1, name: "Grace Hopper", score: 900, is_me: false }] },
      error: null,
    });

    const podium = await getSessionPodium("OPEN01");

    expect(invoke).toHaveBeenCalledWith("get_session_podium", { body: { code: "OPEN01" } });
    expect(podium).toEqual([{ rank: 1, name: "Grace Hopper", accessoryIds: [], score: 900, isMe: false }]);
  });

  test("a podium that the backend answers with an error is a failure", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "not found" } });

    await expect(getSessionPodium("OPEN01")).rejects.toThrow("Error reading the podium: not found");
  });
});

describe("the accessories of a score line", () => {
  test("each line comes with the accessories of its person", async () => {
    invoke.mockResolvedValue({
      data: { podium: [{ rank: 1, name: "Grace Hopper", accessory_ids: ["crown"], score: 900, is_me: false }] },
      error: null,
    });

    const [line] = await getSessionPodium("OPEN01");

    expect(line.accessoryIds).toEqual(["crown"]);
  });

  test("a line has no accessories when the backend does not give them yet", async () => {
    invoke.mockResolvedValue({
      data: { podium: [{ rank: 1, name: "Grace Hopper", score: 900, is_me: false }] },
      error: null,
    });

    const [line] = await getSessionPodium("OPEN01");

    expect(line.accessoryIds).toEqual([]);
  });
});

describe("getFullScoreboard", () => {
  test("the backend gives the line of every player, ranked or not", async () => {
    invoke.mockResolvedValue({
      data: {
        scoreboard: [
          { rank: 1, name: "Grace Hopper", accessory_ids: ["crown"], score: 900, is_me: false },
          { rank: null, name: "Alan Turing", accessory_ids: [], score: 9000, is_me: false },
        ],
      },
      error: null,
    });

    const lines = await getFullScoreboard();

    expect(invoke).toHaveBeenCalledWith("get_full_scoreboard");
    expect(lines).toEqual([
      { rank: 1, name: "Grace Hopper", accessoryIds: ["crown"], score: 900, isMe: false },
      { rank: null, name: "Alan Turing", accessoryIds: [], score: 9000, isMe: false },
    ]);
  });

  test("an answer with an error, as from a backend without the function, is a failure", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "not found" } });

    await expect(getFullScoreboard()).rejects.toThrow("Error reading the full scoreboard: not found");
  });
});
