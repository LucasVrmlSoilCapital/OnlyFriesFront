import React, { useId } from "react";
import { ACCESSORY_GROUPS, type AccessoryId } from "../../config/accessories";
import { NICKNAME_MAX_LENGTH } from "../../config/nickname";
import { useProfileWindowLogic } from "../../hooks";
import { Banner, Button, Field, ModalWindow, ProfilePicture } from "../design";
import { AccessoryChoices } from "./AccessoryChoices";
import { LanguageSwitch } from "./LanguageSwitch";

interface ProfileWindowProps {
  currentNickname: string;
  currentAccessoryIds: AccessoryId[];
  onClose: () => void;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({ currentNickname, currentAccessoryIds, onClose }) => {
  const { nickname, setNickname, wornAccessories, chosenAccessoryIds, chooseAccessory, isSaving, hasSaveFailed, handleSave } = useProfileWindowLogic({
    currentNickname,
    currentAccessoryIds,
    onSaved: onClose,
  });
  const formId = useId();

  return (
    <ModalWindow
      title="Mon profil"
      width="wide"
      onCancel={onClose}
      summary={
        hasSaveFailed && (
          <Banner variant="alert" tag="ERREUR">
            Le profil n'a pas pu être enregistré. Réessayez.
          </Banner>
        )
      }
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          {/* The button is outside the form: the form attribute links the button to the form, and Enter in the field saves. */}
          <Button type="submit" form={formId} busy={isSaving}>
            Enregistrer
          </Button>
        </>
      }
    >
      {/* From 640px, the picture and the nickname are left of the choices: the window fits on a laptop screen. */}
      <div className="grid items-start gap-between sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-between">
          <ProfilePicture accessoryIds={chosenAccessoryIds} label="Votre image" className="h-32 w-32 sm:h-40 sm:w-40" />
          <form id={formId} onSubmit={handleSave} className="self-stretch">
            <Field
              label="Pseudo"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              maxLength={NICKNAME_MAX_LENGTH}
            />
          </form>
          <LanguageSwitch />
        </div>
        <div className="space-y-tight">
          {ACCESSORY_GROUPS.map((group) => (
            <AccessoryChoices
              key={group.id}
              group={group}
              chosenId={wornAccessories[group.id]}
              onChoose={(accessoryId) => chooseAccessory(group.id, accessoryId)}
            />
          ))}
        </div>
      </div>
    </ModalWindow>
  );
};
