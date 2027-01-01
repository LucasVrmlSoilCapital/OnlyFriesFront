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
 * The name and the status are null while unknown: friterie not known yet, loading, or
 * Fritzy API unavailable.
 */
export const useFriterie = (friterieId: string | undefined): FriterieResult => {
  const [friterieName, setFriterieName] = useState<string | null>(null);
  const [friterieStatus, setFriterieStatus] = useState<FriterieStatus | null>(null);
  const [isFriterieStatusLoading, setIsFriterieStatusLoading] = useState(true);

  useEffect(() => {
    if (!friterieId) return;

    // The answer for a friterie dropped in the meantime is ignored.
    let isCurrentFriterie = true;
    const fetchFriterie = async () => {
      try {
        const restaurant = await getRestaurant(friterieId);
        if (!isCurrentFriterie) return;

        setFriterieStatus(getFriterieStatus(restaurant, new Date()));
        setFriterieName(restaurant.name.fr);
      } catch (err) {
        // An unknown status must never prevent ordering
        console.error("Error while fetching the friterie's name and status:", err);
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
