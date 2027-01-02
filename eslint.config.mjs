import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import { noUntranslatedText } from "./eslint-rules/noUntranslatedText.mjs";

// The tunes hold chord names, which nobody reads on the screen.
const NO_SHOWN_TEXT_FOLDERS = ["src/components/game/sound/tunes/**"];

export default defineConfig(
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.vitest } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-new-func": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { args: "none", caughtErrors: "none", ignoreRestSiblings: true }],
      // Create React App did not apply the rules turned off below, and the existing code was not written for them.
      "@typescript-eslint/no-explicit-any": "off",
      "no-case-declarations": "off",
      "preserve-caught-error": "off",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [...NO_SHOWN_TEXT_FOLDERS, "src/locales/**", "src/**/*.test.{ts,tsx}"],
    plugins: { local: { rules: { "no-untranslated-text": noUntranslatedText } } },
    rules: { "local/no-untranslated-text": "error" },
  }
);
