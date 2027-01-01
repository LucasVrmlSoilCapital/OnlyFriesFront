import { i18n } from "./i18n";

type Texts = string | { [key: string]: Texts };

const listTexts = (texts: Texts): string[] =>
  typeof texts === "string" ? [texts] : Object.values(texts).flatMap(listTexts);

describe("French punctuation", () => {
  test("stays on the same line as the word next to it", () => {
    const frenchTexts = listTexts(i18n.getResourceBundle("fr", "translation"));

    expect(frenchTexts.filter((text) => / [:!?;»]|« /.test(text))).toEqual([]);
    expect(i18n.getFixedT("fr")("start.fritzyHelp.link")).toMatch(/\u00a0\?$/);
  });
});
