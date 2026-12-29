import { USUAL_FRITERIE } from "../config/friterie";
import { Position } from "../types/position";
import { RestaurantWithDistanceT, NearbyFriterie } from "../types/restaurant";
import { distanceKm } from "../utils/distanceKm";
import { getFriterieStatus } from "../utils/friterieStatus";
import { getRestaurant, getRestaurantsNear } from "./restaurant";

/** Les friteries de Fritzy les plus proches et la friterie habituelle, de la plus proche à la plus lointaine. */
export const getFriteriesNear = async (position: Position): Promise<NearbyFriterie[]> => {
  const restaurants = await getRestaurantsNear(position);
  const hasUsualFriterie = restaurants.some((restaurant) => restaurant.id === USUAL_FRITERIE.id);
  const restaurantsWithUsual = hasUsualFriterie ? restaurants : [...restaurants, await getUsualRestaurantWithDistance(position)];
  const now = new Date();

  return restaurantsWithUsual
    .map((restaurant) => toNearbyFriterie(restaurant, now))
    .sort((friterie, otherFriterie) => friterie.distanceKm - otherFriterie.distanceKm);
};

// Fritzy ne donne la distance que dans la liste : hors de la liste, elle est calculée ici.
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
