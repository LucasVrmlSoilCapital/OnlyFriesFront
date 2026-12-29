import React from "react";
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

/** La fenêtre des friteries proches. La position n'est demandée qu'à son ouverture. */
export const FriteriePicker: React.FC<FriteriePickerProps> = ({ chosenFriterieId, onChoose, onCancel }) => {
  const nearbyFriteriesSearch = useNearbyFriteriesSearch();

  return (
    <ModalWindow
      title="Choisir une friterie"
      onCancel={onCancel}
      actions={
        <Button variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
      }
    >
      {nearbyFriteriesSearch.state === "loading" && (
        <div className="flex justify-center py-between">
          <FriesLoader />
        </div>
      )}
      {nearbyFriteriesSearch.state === "failed" && (
        <Banner variant="alert" tag="ERREUR">
          Fritzy ne donne pas la liste des friteries. Réessayez plus tard.
        </Banner>
      )}
      {nearbyFriteriesSearch.state === "loaded" && (
        <div className="space-y-between">
          {nearbyFriteriesSearch.isAroundUsualFriterie && (
            <p>
              Votre position n'est pas disponible. Voici les friteries autour de la {USUAL_FRITERIE.name}, avec leur
              distance depuis celle-ci.
            </p>
          )}
          {/* La marge à droite et en bas laisse voir l'ombre des blocs. */}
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

const FriterieButton: React.FC<FriterieButtonProps> = ({ friterie, isChosen, onChoose }) => (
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
        <Badge variant="ok">Ouverte aujourd'hui</Badge>
      ) : (
        <Badge variant="alert">Fermée aujourd'hui</Badge>
      )}
      {isChosen && <Badge variant="neutral">Choisie</Badge>}
    </span>
  </button>
);
