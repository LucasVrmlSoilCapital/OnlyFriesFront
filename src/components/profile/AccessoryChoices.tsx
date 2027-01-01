import type { ParseKeys } from "i18next";
import React from "react";
import { useTranslation } from "react-i18next";
import type { ACCESSORY_GROUPS, AccessoryId } from "../../config/accessories";
import { ProfilePicture } from "../design";

interface AccessoryChoicesProps {
  group: (typeof ACCESSORY_GROUPS)[number];
  chosenId?: AccessoryId;
  onChoose: (accessoryId?: AccessoryId) => void;
}

/** The choices of one accessory group, "none" included: each one is shown by its picture, and only one is taken. */
export const AccessoryChoices: React.FC<AccessoryChoicesProps> = ({ group, chosenId, onChoose }) => {
  const { t } = useTranslation();
  const choices: { id?: AccessoryId; nameKey: ParseKeys }[] = [{ nameKey: group.noneNameKey }, ...group.accessories];

  return (
    <fieldset>
      <legend className="font-medium">{t(group.nameKey)}</legend>
      {/* Five columns: a group fits on one line, and the pictures shrink on a small phone. */}
      <div className="grid max-w-[23rem] grid-cols-5 gap-inside p-1">
        {choices.map(({ id, nameKey }) => (
          <Choice key={nameKey} groupId={group.id} accessoryId={id} name={t(nameKey)} isChosen={id === chosenId} onChoose={() => onChoose(id)} />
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

// The radio button is hidden from the screen, not from the keyboard: the ring of the chosen one and the focus outline are drawn around the picture instead.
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
