import React from "react";
import { useTranslation } from "react-i18next";
import { USUAL_FRITERIE } from "../../config/friterie";
import { useNearbyFriteriesSearch } from "../../hooks/useNearbyFriteriesSearch";
import { NearbyFriterie } from "../../types/restaurant";
import { formatDistance } from "../../utils/formatDistance";
import { Badge, Banner, Button, FriesLoader, ModalWindow } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { FOCUS_CLASSES } from "../design/focusClasses";

interface FriteriePickerProps {
  chosenFriterieId: string;
  onChoose: (friterie: NearbyFriterie) => void;
  onCancel: () => void;
}

/** The window of the nearby friteries. The position is only asked for when it opens. */
export const FriteriePicker: React.FC<FriteriePickerProps> = ({ chosenFriterieId, onChoose, onCancel }) => {
  const { t } = useTranslation();
  const nearbyFriteriesSearch = useNearbyFriteriesSearch();

  return (
    <ModalWindow
      title={t("start.picker.title")}
      onCancel={onCancel}
      actions={
        <Button variant="secondary" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      }
    >
      {nearbyFriteriesSearch.state === "loading" && (
        <div className="flex justify-center py-between">
          <FriesLoader />
        </div>
      )}
      {nearbyFriteriesSearch.state === "failed" && (
        <Banner variant="alert" tag={t("common.errorTag")}>
          {t("start.picker.failed")}
        </Banner>
      )}
      {nearbyFriteriesSearch.state === "loaded" && (
        <div className="space-y-between">
          {nearbyFriteriesSearch.isAroundUsualFriterie && (
            <p>{t("start.picker.positionUnavailable", { name: USUAL_FRITERIE.name })}</p>
          )}
          {/* The margin on the right and at the bottom lets the shadow of the blocks show. */}
          <ul className="space-y-inside pb-1 pr-1">
            {nearbyFriteriesSearch.friteries.map((friterie) => (
              <li key={friterie.id}>
                <FriterieButton friterie={friterie} isChosen={friterie.id === chosenFriterieId} onChoose={onChoose} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </ModalWindow>
  );
};

interface FriterieButtonProps {
  friterie: NearbyFriterie;
  isChosen: boolean;
  onChoose: (friterie: NearbyFriterie) => void;
}

const FriterieButton: React.FC<FriterieButtonProps> = ({ friterie, isChosen, onChoose }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={() => onChoose(friterie)}
      className={`flex w-full flex-col items-start gap-tight p-inside text-left ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}
    >
      <span className="font-medium">{friterie.name}</span>
      <span className="text-note">
        {friterie.city} · {formatDistance(friterie.distanceKm)}
      </span>
      <span className="flex gap-tight">
        {friterie.isOrderableToday ? (
          <Badge variant="ok">{t("start.picker.openToday")}</Badge>
        ) : (
          <Badge variant="alert">{t("start.picker.closedToday")}</Badge>
        )}
        {isChosen && <Badge variant="neutral">{t("start.picker.chosen")}</Badge>}
      </span>
    </button>
  );
};
