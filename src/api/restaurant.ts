import { Position } from '../types/position';
import { RestaurantT, RestaurantWithDistanceT } from '../types/restaurant';

const FRITZY_RESTAURANTS_URL = "https://api.fritzy.be/restaurants";

export const getRestaurant = async (friterieId: string): Promise<RestaurantT> => {
  const response = await fetch(`${FRITZY_RESTAURANTS_URL}/${friterieId}`);
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const restaurantJson = await response.json();

  return restaurantJson.data;
};

export const getRestaurantsNear = async ({ latitude, longitude }: Position): Promise<RestaurantWithDistanceT[]> => {
  const response = await fetch(`${FRITZY_RESTAURANTS_URL}?lat=${latitude}&lng=${longitude}`);
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const restaurantsJson = await response.json();

  return restaurantsJson.data;
};
