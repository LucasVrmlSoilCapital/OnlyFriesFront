import React, { useState } from "react";
import { Button, ModalWindow } from "../design";

const SECRET_WORD = "bintje";

interface CommandLineProps {
  onSecretWord: () => void;
  onClose: () => void;
}

export const CommandLine: React.FC<CommandLineProps> = ({ onSecretWord, onClose }) => {
  const [typedText, setTypedText] = useState("");

  const enterCommand = (event: React.FormEvent) => {
    event.preventDefault();
    const command = typedText.trim().toLowerCase();
    if (command === SECRET_WORD) {
      onSecretWord();
    }
  };

  return (
    <ModalWindow
      title="Le passe-plat"
      onCancel={onClose}
      actions={
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <form onSubmit={enterCommand}>
        <input aria-label="Votre message" value={typedText} onChange={(event) => setTypedText(event.target.value)} />
      </form>
    </ModalWindow>
  );
};
