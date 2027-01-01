import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { i18n, type Language } from "./i18n";

export const renderIn = (language: Language, ui: ReactElement): RenderResult => {
  i18n.changeLanguage(language);
  return render(ui);
};

/** Every test of the file runs in French. */
export const runTestsInFrench = (): void => {
  beforeEach(() => {
    i18n.changeLanguage("fr");
  });
};
