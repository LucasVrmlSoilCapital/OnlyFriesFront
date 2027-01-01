import '@testing-library/jest-dom/vitest';

// Testing Library only sees fake timers when the global "jest" exists: without it, waitFor and findBy stay stuck on Vitest's.
vi.stubGlobal("jest", { advanceTimersByTime: (milliseconds: number) => vi.advanceTimersByTime(milliseconds) });

// Every test starts in English. The tests that run without a page (node environment) show no text.
if (typeof window !== "undefined") {
  const { i18n } = await import("./i18n");
  beforeEach(() => {
    i18n.changeLanguage("en");
  });
}
