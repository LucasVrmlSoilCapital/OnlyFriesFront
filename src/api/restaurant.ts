import { RestaurantOpeningT } from '../types/restaurant';

const FRITZY_RESTAURANT_URL = "https://api.fritzy.be/restaurants/b5ce1d14-b4b4-493c-846b-eaab8a464240";

/**
 * Récupère les horaires et fermetures de la friterie depuis l'API Fritzy
 */
export const getRestaurant = async (): Promise<RestaurantOpeningT> => {
  const response = await fetch(FRITZY_RESTAURANT_URL);
  if (!response.ok) {
    throw new Error(`Erreur HTTP: ${response.status}`);
  }

  const restaurantJson = await response.json();

  return restaurantJson.data;
};
