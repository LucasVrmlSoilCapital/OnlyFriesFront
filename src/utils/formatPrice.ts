import { FORMAT_LOCALES, getLanguage, type Language } from "../i18n";

const createPriceFormat = (language: Language) =>
  new Intl.NumberFormat(FORMAT_LOCALES[language], { style: "currency", currency: "EUR" });

const PRICE_FORMATS: Record<Language, Intl.NumberFormat> = { en: createPriceFormat("en"), fr: createPriceFormat("fr") };

export const formatPrice = (price: number): string => PRICE_FORMATS[getLanguage()].format(price);
