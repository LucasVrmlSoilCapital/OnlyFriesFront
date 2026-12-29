import { RestaurantOpeningT } from '../types/restaurant';

const FRITZY_RESTAURANTS_URL = "https://api.fritzy.be/restaurants";

/**
 * Récupère les horaires et fermetures d'une friterie depuis l'API Fritzy
 */
export const getRestaurant = async (friterieId: string): Promise<RestaurantOpeningT> => {
  const response = await fetch(`${FRITZY_RESTAURANTS_URL}/${friterieId}`);
  if (!response.ok) {
    throw new Error(`Erreur HTTP: ${response.status}`);
  }

  const restaurantJson = await response.json();

  return restaurantJson.data;
};
