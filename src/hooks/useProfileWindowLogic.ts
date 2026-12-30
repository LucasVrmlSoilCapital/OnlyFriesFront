import React, { useState } from "react";
import { saveProfile } from "../api/auth";
import { ACCESSORY_GROUPS, type AccessoryGroupId, type AccessoryId } from "../config/accessories";
import { wornAccessoriesOf } from "../utils/wornAccessories";

interface ProfileWindowLogicProps {
  currentNickname: string;
  currentAccessoryIds: AccessoryId[];
  onSaved: () => void;
}

export const useProfileWindowLogic = ({ currentNickname, currentAccessoryIds, onSaved }: ProfileWindowLogicProps) => {
  const [nickname, setNickname] = useState(currentNickname);
  const [wornAccessories, setWornAccessories] = useState(() => wornAccessoriesOf(currentAccessoryIds));
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);

  const chosenAccessoryIds = ACCESSORY_GROUPS.flatMap(({ id }) => wornAccessories[id] ?? []);

  const chooseAccessory = (groupId: AccessoryGroupId, accessoryId?: AccessoryId) =>
    setWornAccessories((current) => ({ ...current, [groupId]: accessoryId }));

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setHasSaveFailed(false);
    setIsSaving(true);
    try {
      await saveProfile(nickname, chosenAccessoryIds);
      onSaved();
    } catch (error) {
      setHasSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  return { nickname, setNickname, wornAccessories, chosenAccessoryIds, chooseAccessory, isSaving, hasSaveFailed, handleSave };
};
