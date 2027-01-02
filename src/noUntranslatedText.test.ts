// @vitest-environment node
import { ESLint } from "eslint";

// The lint of the project, run on a source that exists only in the test.
const findUntranslatedTexts = async (source: string, filePath = "src/components/Example.tsx") => {
  const [result] = await new ESLint().lintText(source, { filePath });

  return result.messages.filter(({ ruleId }) => ruleId === "local/no-untranslated-text").map(({ message }) => message);
};

const reported = (text: string) => `Take this text from the language files (src/locales): "${text}"`;

describe("The lint on texts written in the code", () => {
  test("reports a French and an English sentence between the tags of a component", async () => {
    const source = `export const Example = () => (
      <div>
        <p>La friterie est fermée.</p>
        <p>the friterie is closed</p>
      </div>
    );`;

    const messages = await findUntranslatedTexts(source);

    expect(messages).toEqual([reported("La friterie est fermée."), reported("the friterie is closed")]);
  });

  test("reports a text in an attribute a person reads or hears", async () => {
    const source = `export const Example = () => (
      <div>
        <button aria-label="close the window" title="Fermer" />
        <input placeholder="your code" />
        <img alt={"a cone of fries"} />
      </div>
    );`;

    const messages = await findUntranslatedTexts(source);

    expect(messages).toEqual([
      reported("close the window"),
      reported("Fermer"),
      reported("your code"),
      reported("a cone of fries"),
    ]);
  });

  test("reports a text in a property a design component shows", async () => {
    const source = `export const Example = () => (
      <div>
        <ConfirmationModal question="sure" detail="no way back" confirmLabel="pay now" cancelLabel="not yet" />
        <MessageModal text="nothing here" closeLabel="got it" />
        <Field hint="six characters" error="unknown code" />
        <Banner tag="closed" />
        <Tile options="no salt" />
        <Receipt personName="someone" />
      </div>
    );`;

    const messages = await findUntranslatedTexts(source);

    const texts = ["sure", "no way back", "pay now", "not yet", "nothing here", "got it", "six characters", "unknown code", "closed", "no salt", "someone"];
    expect(messages).toEqual(texts.map(reported));
  });

  test("reports the texts a condition chooses between, and the words around a value", async () => {
    const source = `export const Example = ({ isOpen, name }: { isOpen: boolean; name: string }) => (
      <div>
        <p>{isOpen ? "open" : "closed"}</p>
        <p>{\`hello \${name}\`}</p>
      </div>
    );`;

    const messages = await findUntranslatedTexts(source);

    expect(messages).toEqual([reported("open"), reported("closed"), reported("hello")]);
  });

  test("reports a sentence kept by a hook, outside any tag", async () => {
    const source = `export const useExample = () => {
      const failures = { closing: "Les commandes restent ouvertes", reading: "pièce introuvable" };
      return { failures, error: "Try again.", fallback: "Choice", iban: "IBAN manquant", tile: "A cone", total: "Total (€)", link: "Sign-in", line: "Order - paid" };
    };`;

    const messages = await findUntranslatedTexts(source, "src/hooks/useExample.ts");

    expect(messages).toEqual([
      reported("Les commandes restent ouvertes"),
      reported("pièce introuvable"),
      reported("Try again."),
      reported("Choice"),
      reported("IBAN manquant"),
      reported("A cone"),
      reported("Total (€)"),
      reported("Sign-in"),
      reported("Order - paid"),
    ]);
  });

  test("lets class names, test ids, keys, URLs, logs, error messages and compared values through", async () => {
    const source = `export const Example = ({ pressedKey, code }: { pressedKey: string; code: string }) => {
      console.error("Error while loading the session:", code);
      if (pressedKey === "Escape") throw new Error("User ID is undefined");
      return (
        <a key="Session link" data-testid="Session link" className={code ? "flex underline" : "Hidden link"}
          href="https://api.fritzy.be/menu" rel="noopener noreferrer">
          <svg><path d="M6 12 L18 12" /></svg>
          {t("session.title")} OnlyFries {code} €
        </a>
      );
    };`;

    const messages = await findUntranslatedTexts(source);

    expect(messages).toEqual([]);
  });

  test("reports a text of the game, in its rules and in its components", async () => {
    const source = `export const Example = () => <p>Partie terminée</p>;`;

    const inGameRules = await findUntranslatedTexts(source, "src/game/Example.tsx");
    const inGameComponents = await findUntranslatedTexts(source, "src/components/game/Example.tsx");

    expect(inGameRules).toEqual([reported("Partie terminée")]);
    expect(inGameComponents).toEqual([reported("Partie terminée")]);
  });

  test("passes an SVG path and a name written in code", async () => {
    const source = "export const paint = (x: number) => [new Path2D(`M${x} ${x} l 5 5`), \"ArrowUp\"];";

    const messages = await findUntranslatedTexts(source, "src/components/game/example.ts");

    expect(messages).toEqual([]);
  });

  test("passes the chord names of the tunes", async () => {
    const source = `export const chords = ["Gm", "Eb"];`;

    const messages = await findUntranslatedTexts(source, "src/components/game/sound/tunes/example.ts");

    expect(messages).toEqual([]);
  });
});
