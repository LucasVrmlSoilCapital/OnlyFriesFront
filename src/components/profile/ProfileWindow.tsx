import React, { useId } from "react";
import { NICKNAME_MAX_LENGTH } from "../../config/nickname";
import { useProfileWindowLogic } from "../../hooks";
import { Banner, Button, Field, ModalWindow } from "../design";

interface ProfileWindowProps {
  currentNickname: string;
  onClose: () => void;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({ currentNickname, onClose }) => {
  const { nickname, setNickname, isSaving, hasSaveFailed, handleSave } = useProfileWindowLogic({
    currentNickname,
    onSaved: onClose,
  });
  const formId = useId();

  return (
    <ModalWindow
      title="Mon profil"
      onCancel={onClose}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          {/* Le bouton est hors du formulaire : l'attribut form l'y rattache, et Entrée dans le champ enregistre. */}
          <Button type="submit" form={formId} busy={isSaving}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSave} className="space-y-between">
        <Field
          label="Pseudo"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          maxLength={NICKNAME_MAX_LENGTH}
        />
        {hasSaveFailed && (
          <Banner variant="alert" tag="ERREUR">
            Le pseudo n'a pas pu être enregistré. Réessayez.
          </Banner>
        )}
      </form>
    </ModalWindow>
  );
};
