import { useState, useEffect } from 'react';
import { getRestaurant } from '../api/restaurant';
import { FriterieStatus } from '../types/restaurant';
import { getFriterieStatus } from '../utils/friterieStatus';

interface FriterieResult {
  friterieName: string | null;
  friterieStatus: FriterieStatus | null;
  isFriterieStatusLoading: boolean;
}

/**
 * Le nom et le statut sont null tant qu'ils sont inconnus : friterie pas encore connue, chargement en cours ou
 * API Fritzy indisponible.
 */
export const useFriterie = (friterieId: string | undefined): FriterieResult => {
  const [friterieName, setFriterieName] = useState<string | null>(null);
  const [friterieStatus, setFriterieStatus] = useState<FriterieStatus | null>(null);
  const [isFriterieStatusLoading, setIsFriterieStatusLoading] = useState(true);

  useEffect(() => {
    if (!friterieId) return;

    // La réponse pour une friterie abandonnée entre-temps est ignorée.
    let isCurrentFriterie = true;
    const fetchFriterie = async () => {
      try {
        const restaurant = await getRestaurant(friterieId);
        if (!isCurrentFriterie) return;

        setFriterieStatus(getFriterieStatus(restaurant, new Date()));
        setFriterieName(restaurant.name.fr);
      } catch (err) {
        // Un statut inconnu ne doit jamais empêcher de commander
        console.error('Erreur lors de la récupération du nom et du statut de la friterie:', err);
      } finally {
        if (isCurrentFriterie) setIsFriterieStatusLoading(false);
      }
    };

    setFriterieName(null);
    setFriterieStatus(null);
    setIsFriterieStatusLoading(true);
    fetchFriterie();

    return () => {
      isCurrentFriterie = false;
    };
  }, [friterieId]);

  return { friterieName, friterieStatus, isFriterieStatusLoading };
};
