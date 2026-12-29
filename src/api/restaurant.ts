import { Position } from '../types/position';
import { RestaurantT, RestaurantWithDistanceT } from '../types/restaurant';

const FRITZY_RESTAURANTS_URL = "https://api.fritzy.be/restaurants";

/**
 * Récupère le nom, les horaires et les fermetures d'une friterie depuis l'API Fritzy
 */
export const getRestaurant = async (friterieId: string): Promise<RestaurantT> => {
  const response = await fetch(`${FRITZY_RESTAURANTS_URL}/${friterieId}`);
  if (!response.ok) {
    throw new Error(`Erreur HTTP: ${response.status}`);
  }

  const restaurantJson = await response.json();

  return restaurantJson.data;
};

/** Récupère les friteries les plus proches d'une position, chacune avec sa distance. */
export const getRestaurantsNear = async ({ latitude, longitude }: Position): Promise<RestaurantWithDistanceT[]> => {
  const response = await fetch(`${FRITZY_RESTAURANTS_URL}?lat=${latitude}&lng=${longitude}`);
  if (!response.ok) {
    throw new Error(`Erreur HTTP: ${response.status}`);
  }

  const restaurantsJson = await response.json();

  return restaurantsJson.data;
};
