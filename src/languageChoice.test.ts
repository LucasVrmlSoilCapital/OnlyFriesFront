// Each test loads i18n.ts again, because i18n.ts reads the browser's language only once, when the app starts.
const startApp = async () => {
  vi.resetModules();
  return import("./i18n");
};

const useBrowserIn = (language: string) => vi.spyOn(navigator, "language", "get").mockReturnValue(language);

describe("the language of the app", () => {
  beforeEach(() => localStorage.clear());

  test("at the first visit, a French browser gets French", async () => {
    useBrowserIn("fr-BE");

    const { getLanguage } = await startApp();

    expect(getLanguage()).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");
  });

  test("at the first visit, a browser in any other language gets English", async () => {
    useBrowserIn("nl-BE");

    const { getLanguage } = await startApp();

    expect(getLanguage()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  test("a language chosen by the person is kept at the next visit, whatever the browser says", async () => {
    useBrowserIn("fr-BE");
    const firstVisit = await startApp();
    firstVisit.chooseLanguage("en");

    const { getLanguage } = await startApp();

    expect(getLanguage()).toBe("en");
  });

  test("choosing a language changes the page's language at once", async () => {
    useBrowserIn("en-GB");
    const { chooseLanguage, getLanguage } = await startApp();

    chooseLanguage("fr");

    expect(getLanguage()).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");
  });
});
