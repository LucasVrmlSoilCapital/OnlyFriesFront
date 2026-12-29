import React from "react";
import { Button, ModalWindow } from "../design";

export const CommandLine: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalWindow
    title="Le passe-plat"
    onCancel={onClose}
    actions={
      <Button variant="secondary" onClick={onClose}>
        Fermer
      </Button>
    }
  >
    <input aria-label="Votre message" />
  </ModalWindow>
);
