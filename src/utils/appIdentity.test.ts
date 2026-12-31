import { readFileSync } from "fs";
import colors from "../config/colors.json";

// Le navigateur lit ces fichiers tels quels : le test les lit dans public/, comme le site les sert.
const readIndexPage = () => new DOMParser().parseFromString(readFileSync("public/index.html", "utf8"), "text/html");
const readManifest = () => JSON.parse(readFileSync("public/manifest.json", "utf8"));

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
});
