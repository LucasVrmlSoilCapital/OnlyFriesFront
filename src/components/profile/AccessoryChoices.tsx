import React from "react";
import type { ACCESSORY_GROUPS, AccessoryId } from "../../config/accessories";
import { ProfilePicture } from "../design";

interface AccessoryChoicesProps {
  group: (typeof ACCESSORY_GROUPS)[number];
  chosenId?: AccessoryId;
  onChoose: (accessoryId?: AccessoryId) => void;
}

/** Les choix d'un groupe d'accessoires, « aucun » compris : chacun est montré par son image, et un seul est pris. */
export const AccessoryChoices: React.FC<AccessoryChoicesProps> = ({ group, chosenId, onChoose }) => {
  const choices: { id?: AccessoryId; name: string }[] = [{ name: group.noneName }, ...group.accessories];

  return (
    <fieldset>
      <legend className="font-medium">{group.name}</legend>
      {/* Cinq colonnes : un groupe tient sur une ligne, et les images rétrécissent sur un petit téléphone. */}
      <div className="grid max-w-[23rem] grid-cols-5 gap-inside p-1">
        {choices.map(({ id, name }) => (
          <Choice key={name} groupId={group.id} accessoryId={id} name={name} isChosen={id === chosenId} onChoose={() => onChoose(id)} />
        ))}
      </div>
    </fieldset>
  );
};

interface ChoiceProps {
  groupId: string;
  accessoryId?: AccessoryId;
  name: string;
  isChosen: boolean;
  onChoose: () => void;
}

// Le bouton radio est caché à l'écran, pas au clavier : l'image prend son anneau et son contour de focus.
const Choice: React.FC<ChoiceProps> = ({ groupId, accessoryId, name, isChosen, onChoose }) => (
  <label className="relative cursor-pointer">
    <input type="radio" name={groupId} aria-label={name} checked={isChosen} onChange={onChoose} className="peer sr-only" />
    <span
      aria-hidden="true"
      className="block rounded-full peer-checked:ring-4 peer-checked:ring-action peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[6px] peer-focus-visible:outline-ink"
    >
      <ProfilePicture accessoryIds={accessoryId ? [accessoryId] : []} label={name} className="aspect-square w-full" />
    </span>
  </label>
);
