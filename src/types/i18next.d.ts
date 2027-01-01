import type { en } from "../locales/en";

declare module "i18next" {
  // A key that en.ts does not hold fails the type check.
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}
