import { useState, useEffect } from 'react';
import { getRestaurant } from '../api/restaurant';
import { FriterieStatus } from '../types/restaurant';
import { getFriterieStatus } from '../utils/friterieStatus';

/**
 * Renvoie null tant que le statut est inconnu : chargement en cours ou API Fritzy indisponible.
 */
export const useFriterieStatus = (): FriterieStatus | null => {
  const [friterieStatus, setFriterieStatus] = useState<FriterieStatus | null>(null);

  useEffect(() => {
    const fetchFriterieStatus = async () => {
      try {
        const restaurant = await getRestaurant();
        setFriterieStatus(getFriterieStatus(restaurant, new Date()));
      } catch (err) {
        // Un statut inconnu ne doit jamais empêcher de commander
        console.error('Erreur lors de la récupération du statut de la friterie:', err);
      }
    };

    fetchFriterieStatus();
  }, []);

  return friterieStatus;
};
