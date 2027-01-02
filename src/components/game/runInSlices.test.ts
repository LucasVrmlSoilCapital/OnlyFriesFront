import { runInSlices } from "./runInSlices";

describe("work done in slices", () => {
  test("the browser paints between two jobs that take long together", async () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const done: string[] = [];
    const longJob = () => {
      now += 50;
      done.push("long job");
    };

    requestAnimationFrame(() => done.push("paint"));
    await runInSlices([longJob, () => done.push("next job")], new AbortController().signal);

    expect(done).toEqual(["long job", "paint", "next job"]);
  });
});
