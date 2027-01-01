import { FORMAT_LOCALES, getLanguage, type Language } from "../i18n";

const createDistanceFormat = (language: Language) =>
  new Intl.NumberFormat(FORMAT_LOCALES[language], { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const DISTANCE_FORMATS: Record<Language, Intl.NumberFormat> = { en: createDistanceFormat("en"), fr: createDistanceFormat("fr") };

export const formatDistance = (distanceKm: number): string => `${DISTANCE_FORMATS[getLanguage()].format(distanceKm)} km`;
