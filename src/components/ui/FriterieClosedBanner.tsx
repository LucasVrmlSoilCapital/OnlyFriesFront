import React from 'react';
import { FriterieStatus } from '../../types/restaurant';
import { formatFriterieClosedMessage } from '../../utils/friterieStatus';

export interface FriterieClosedBannerProps {
  friterieStatus: FriterieStatus | null;
}

export const FriterieClosedBanner: React.FC<FriterieClosedBannerProps> = ({ friterieStatus }) => {
  if (friterieStatus === null || friterieStatus.isOrderableToday) {
    return null;
  }

  return (
    <div role="alert" className="bg-warning-100 border border-warning-500 text-warning-700 font-medium rounded-lg p-4 text-center">
      {formatFriterieClosedMessage(friterieStatus.reopensAt)}
    </div>
  );
};
