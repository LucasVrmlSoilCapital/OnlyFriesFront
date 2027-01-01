import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { describeNotAdded, type NotAdded } from "../../utils/matchPastOrder";

interface LastOrderProps {
  canOffer: boolean;
  notAdded: NotAdded[];
  onTake: () => void;
}

/** The button that takes the last order again, and the list of what it could not put in the cart. */
export const LastOrder: React.FC<LastOrderProps> = ({ canOffer, notAdded, onTake }) => {
  const { t } = useTranslation();

  return (
    <div className="grid justify-items-center gap-inside font-body text-body text-ink">
      {canOffer && (
        <Button variant="secondary" onClick={onTake}>
          {t("order.lastOrder.take")}
        </Button>
      )}
      {notAdded.length > 0 && (
        <div role="status" data-testid="not-added" className={`justify-self-stretch p-inside text-left ${BLOCK_CLASSES}`}>
          <p className="font-medium">{t("order.lastOrder.notAddedTitle")}</p>
          <ul className="list-inside list-disc">
            {describeNotAdded(notAdded).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
