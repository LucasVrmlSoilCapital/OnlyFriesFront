import { readFileSync } from "fs";

// Le navigateur lit ces fichiers tels quels : le test les lit dans public/, comme le site les sert.
const readIndexPage = () => new DOMParser().parseFromString(readFileSync("public/index.html", "utf8"), "text/html");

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
});
