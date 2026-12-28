const PRICE_FORMAT = new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR" });

export const formatPrice = (price: number): string => PRICE_FORMAT.format(price);
