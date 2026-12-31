import { existsSync, readFileSync } from "fs";
import colors from "../config/colors.json";

// Le navigateur lit ces fichiers tels quels : le test les lit dans public/, comme le site les sert.
const readIndexPage = () => new DOMParser().parseFromString(readFileSync("public/index.html", "utf8"), "text/html");
const readManifest = () => JSON.parse(readFileSync("public/manifest.json", "utf8"));

// Un PNG donne sa largeur et sa hauteur dans les octets 16 à 23.
const readPngSize = (file: string) => {
  const png = readFileSync(`public/${file}`);
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

describe("App identity", () => {
  test("the tab is titled OnlyFries then what the page is for", () => {
    const page = readIndexPage();

    expect(page.title).toBe("OnlyFries · Commander des frites ensemble");
  });

  test("the description of the page says in French what the app does", () => {
    const page = readIndexPage();

    expect(page.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(
      "Commandez vos frites à plusieurs : créez une session, partagez son code, et chacun ajoute sa commande."
    );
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

  test("the page is in French, its message without JavaScript included", () => {
    const page = readIndexPage();

    expect(page.documentElement.lang).toBe("fr");
    expect(page.querySelector("noscript")?.textContent).toBe("Activez JavaScript pour utiliser OnlyFries.");
  });

  test("index.html and robots.txt keep none of Create React App's comments", () => {
    const indexPageSource = readFileSync("public/index.html", "utf8");
    const robotsSource = readFileSync("public/robots.txt", "utf8");

    expect(indexPageSource).not.toContain("<!--");
    expect(robotsSource).toBe("User-agent: *\nDisallow:\n");
  });

  test("public/ holds none of Create React App's logo files", () => {
    expect(existsSync("public/logo192.png")).toBe(false);
    expect(existsSync("public/logo512.png")).toBe(false);
  });
});
