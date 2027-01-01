import { USUAL_FRITERIE } from "../config/friterie";
import { Position } from "../types/position";
import { RestaurantWithDistanceT, NearbyFriterie } from "../types/restaurant";
import { distanceKm } from "../utils/distanceKm";
import { getFriterieStatus } from "../utils/friterieStatus";
import { getRestaurant, getRestaurantsNear } from "./restaurant";

/** The nearest Fritzy friteries and the usual one, from nearest to farthest. */
export const getFriteriesNear = async (position: Position): Promise<NearbyFriterie[]> => {
  const restaurants = await getRestaurantsNear(position);
  const hasUsualFriterie = restaurants.some((restaurant) => restaurant.id === USUAL_FRITERIE.id);
  const restaurantsWithUsual = hasUsualFriterie ? restaurants : [...restaurants, await getUsualRestaurantWithDistance(position)];
  const now = new Date();

  return restaurantsWithUsual
    .map((restaurant) => toNearbyFriterie(restaurant, now))
    .sort((friterie, otherFriterie) => friterie.distanceKm - otherFriterie.distanceKm);
};

// Fritzy only gives the distance in the list: outside the list, it is computed here.
const getUsualRestaurantWithDistance = async (position: Position): Promise<RestaurantWithDistanceT> => {
  const restaurant = await getRestaurant(USUAL_FRITERIE.id);

  return { ...restaurant, distance: distanceKm(position, restaurant) };
};

const toNearbyFriterie = (restaurant: RestaurantWithDistanceT, now: Date): NearbyFriterie => ({
  id: restaurant.id,
  name: restaurant.name.fr,
  city: restaurant.address.city,
  distanceKm: restaurant.distance,
  isOrderableToday: getFriterieStatus(restaurant, now).isOrderableToday,
});
