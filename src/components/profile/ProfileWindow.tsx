import React, { useId } from "react";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();

  return (
    <ModalWindow
      title={t("profile.window.title")}
      width="wide"
      onCancel={onClose}
      summary={
        hasSaveFailed && (
          <Banner variant="alert" tag={t("common.errorTag")}>
            {t("profile.window.saveFailed")}
          </Banner>
        )
      }
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          {/* The button is outside the form: the form attribute links the button to the form, and Enter in the field saves. */}
          <Button type="submit" form={formId} busy={isSaving}>
            {t("profile.window.save")}
          </Button>
        </>
      }
    >
      {/* From 640px, the picture and the nickname are left of the choices: the window fits on a laptop screen. */}
      <div className="grid items-start gap-between sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-col items-center gap-between">
          <ProfilePicture accessoryIds={chosenAccessoryIds} label={t("profile.window.picture")} className="h-32 w-32 sm:h-40 sm:w-40" />
          <form id={formId} onSubmit={handleSave} className="self-stretch">
            <Field
              label={t("profile.window.nickname")}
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
