import { useState, useEffect } from 'react';
import { getRestaurant } from '../api/restaurant';
import { FriterieStatus } from '../types/restaurant';
import { getFriterieStatus } from '../utils/friterieStatus';

interface FriterieStatusResult {
  friterieStatus: FriterieStatus | null;
  isFriterieStatusLoading: boolean;
}

/**
 * Le statut est null tant qu'il est inconnu : chargement en cours ou API Fritzy indisponible.
 */
export const useFriterie = (friterieId: string): FriterieStatusResult => {
  const [friterieStatus, setFriterieStatus] = useState<FriterieStatus | null>(null);
  const [isFriterieStatusLoading, setIsFriterieStatusLoading] = useState(true);

  useEffect(() => {
    const fetchFriterieStatus = async () => {
      try {
        const restaurant = await getRestaurant(friterieId);
        setFriterieStatus(getFriterieStatus(restaurant, new Date()));
      } catch (err) {
        // Un statut inconnu ne doit jamais empêcher de commander
        console.error('Erreur lors de la récupération du statut de la friterie:', err);
      } finally {
        setIsFriterieStatusLoading(false);
      }
    };

    fetchFriterieStatus();
  }, [friterieId]);

  return { friterieStatus, isFriterieStatusLoading };
};
