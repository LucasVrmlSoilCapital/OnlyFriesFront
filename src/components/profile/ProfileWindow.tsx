import React, { useState } from "react";
import { Button, Field, ModalWindow } from "../design";

interface ProfileWindowProps {
  currentNickname: string;
  onClose: () => void;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({ currentNickname, onClose }) => {
  const [nickname, setNickname] = useState(currentNickname);

  return (
    <ModalWindow
      title="Mon profil"
      onCancel={onClose}
      actions={
        <Button variant="secondary" onClick={onClose}>
          Annuler
        </Button>
      }
    >
      <Field label="Pseudo" value={nickname} onChange={(event) => setNickname(event.target.value)} />
    </ModalWindow>
  );
};
