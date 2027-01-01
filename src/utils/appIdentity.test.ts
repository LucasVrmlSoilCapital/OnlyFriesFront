import { existsSync, readFileSync } from "fs";
import colors from "../config/colors.json";
import { i18n } from "../i18n";

// The test reads the sources of the page: index.html at the root, and the files served as they are in public/.
const readIndexPage = () => new DOMParser().parseFromString(readFileSync("index.html", "utf8"), "text/html");
const readManifest = () => JSON.parse(readFileSync("public/manifest.json", "utf8"));

// A PNG holds its width and height in bytes 16 to 23.
const readPngSize = (file: string) => {
  const png = readFileSync(`public/${file}`);
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

const openIndexPage = () => {
  document.head.innerHTML = readIndexPage().head.innerHTML;
};

const shownDescription = () => document.querySelector('meta[name="description"]')?.getAttribute("content");

describe("App identity", () => {
  test("before the app starts, the tab is titled OnlyFries then what the page is for, in French", () => {
    const page = readIndexPage();

    expect(page.title).toBe("OnlyFries · Commander des frites ensemble");
  });

  test("before the app starts, the description of the page says in French what the app does", () => {
    const page = readIndexPage();

    expect(page.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(
      "Commandez vos frites à plusieurs : créez une session, partagez son code, et chacun ajoute sa commande."
    );
  });

  test("when the app is in English, the tab title and the description of the page are too", () => {
    openIndexPage();

    i18n.changeLanguage("en");

    expect(document.title).toBe("OnlyFries · Order fries together");
    expect(shownDescription()).toBe("Order your fries as a group: create a session, share its code, and everyone adds their order.");
  });

  test("a switch to French puts the tab title and the description in French", () => {
    openIndexPage();
    i18n.changeLanguage("en");

    i18n.changeLanguage("fr");

    expect(document.title).toBe("OnlyFries · Commander des frites ensemble");
    expect(shownDescription()).toBe(
      "Commandez vos frites à plusieurs\u00a0: créez une session, partagez son code, et chacun ajoute sa commande."
    );
  });

  test("at the start of the app, the tab title and the description take the language of the app", async () => {
    openIndexPage();
    localStorage.setItem("onlyfries.language", "en");
    // The i18next package stays loaded after the module reset, with the listener of the first start. The test removes that listener, because it would set the title and description even if the second start did not.
    i18n.off("languageChanged");
    vi.resetModules();

    await import("../i18n");

    expect(document.title).toBe("OnlyFries · Order fries together");
    expect(shownDescription()).toBe("Order your fries as a group: create a session, share its code, and everyone adds their order.");
  });

  test("the installed app is named OnlyFries", () => {
    const manifest = readManifest();

    expect(manifest).toMatchObject({ short_name: "OnlyFries", name: "OnlyFries" });
  });

  test("the browser and the installed app take the yellow of the pages", () => {
    const page = readIndexPage();
    const manifest = readManifest();

    expect(page.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(colors.page);
    expect(manifest).toMatchObject({ theme_color: colors.page, background_color: colors.page });
  });

  test("the tab shows the SVG icon, or the ICO one where a browser cannot draw SVG", () => {
    const page = readIndexPage();

    const tabIconPaths = Array.from(page.querySelectorAll('link[rel="icon"]'), (link) => link.getAttribute("href"));
    expect(tabIconPaths).toEqual(["/favicon.ico", "/favicon.svg"]);
    expect(existsSync("public/favicon.ico")).toBe(true);
    expect(existsSync("public/favicon.svg")).toBe(true);
  });

  test("the page links the manifest and the icon of a phone's home screen", () => {
    const page = readIndexPage();

    expect(page.querySelector('link[rel="manifest"]')?.getAttribute("href")).toBe("/manifest.json");
    expect(page.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href")).toBe("/icon-192.png");
  });

  test("the installed app has icons of 192 and 512 pixels", () => {
    const manifest = readManifest();

    expect(manifest.icons).toContainEqual({ src: "icon-192.png", type: "image/png", sizes: "192x192" });
    expect(manifest.icons).toContainEqual({ src: "icon-512.png", type: "image/png", sizes: "512x512" });
    expect(readPngSize("icon-192.png")).toBe("192x192");
    expect(readPngSize("icon-512.png")).toBe("512x512");
  });

  test("before the app starts, the page is in French", () => {
    const page = readIndexPage();

    expect(page.documentElement.lang).toBe("fr");
  });

  test("without JavaScript, the page asks in French and in English to turn it on", () => {
    const page = readIndexPage();

    const message = page.querySelector("noscript");

    expect(message?.textContent).toBe("Activez JavaScript pour utiliser OnlyFries. Turn on JavaScript to use OnlyFries.");
    expect(message?.querySelector('[lang="en"]')?.textContent).toBe("Turn on JavaScript to use OnlyFries.");
  });

  test("index.html and robots.txt keep none of Create React App's comments", () => {
    const indexPageSource = readFileSync("index.html", "utf8");
    const robotsSource = readFileSync("public/robots.txt", "utf8");

    expect(indexPageSource).not.toContain("<!--");
    expect(robotsSource).toBe("User-agent: *\nDisallow:\n");
  });

  test("public/ holds none of Create React App's logo files", () => {
    expect(existsSync("public/logo192.png")).toBe(false);
    expect(existsSync("public/logo512.png")).toBe(false);
  });
});
