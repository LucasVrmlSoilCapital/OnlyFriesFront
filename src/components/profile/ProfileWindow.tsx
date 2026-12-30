import React, { useId, useState } from "react";
import { saveNickname } from "../../api/auth";
import { NICKNAME_MAX_LENGTH } from "../../config/nickname";
import { Button, Field, ModalWindow } from "../design";

interface ProfileWindowProps {
  currentNickname: string;
  onClose: () => void;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({ currentNickname, onClose }) => {
  const [nickname, setNickname] = useState(currentNickname);
  const formId = useId();

  const saveAndClose = async (event: React.FormEvent) => {
    event.preventDefault();
    await saveNickname(nickname);
    onClose();
  };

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
          <Button type="submit" form={formId}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={saveAndClose}>
        <Field
          label="Pseudo"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          maxLength={NICKNAME_MAX_LENGTH}
        />
      </form>
    </ModalWindow>
  );
};
