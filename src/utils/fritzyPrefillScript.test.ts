import { readFileSync } from "fs";

// Tampermonkey lance ce script sur app.fritzy.be : le test le lance de la même façon, dans la page de jsdom.
const runFritzyPrefillScript = () => {
  const script = readFileSync("public/fritzy-prefill.user.js", "utf8");
  // eslint-disable-next-line no-new-func
  new Function(script)();
};

describe("Fritzy userscript", () => {
  test("the userscript the site serves fills Fritzy's cart from the prefill parameter of the address, then removes that parameter", () => {
    const cart = { value: [{ id: "friterie", items: [{ id: "fries", qty: 2 }] }] };
    const prefill = encodeURIComponent(btoa(JSON.stringify(cart)));

    window.history.replaceState({}, "", `/r?id=friterie&prefill=${prefill}`);

    runFritzyPrefillScript();

    expect(JSON.parse(localStorage.getItem("bags") as string)).toEqual(cart);
    expect(window.location.search).toBe("?id=friterie");
  });
});
