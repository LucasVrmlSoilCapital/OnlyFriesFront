import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";

const FOCUSABLE_SELECTOR = "button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

interface ConfirmationModalProps {
  question: string;
  detail: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  question,
  detail,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) => (
  <ModalWindow
    title={question}
    onCancel={onCancel}
    actions={
      <>
        <Button variant="secondary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button onClick={onConfirm}>{confirmLabel}</Button>
      </>
    }
  >
    {detail}
  </ModalWindow>
);

interface MessageModalProps {
  title: string;
  text: string;
  closeLabel: string;
  onClose: () => void;
}

export const MessageModal: React.FC<MessageModalProps> = ({ title, text, closeLabel, onClose }) => (
  <ModalWindow title={title} onCancel={onClose} actions={<Button onClick={onClose}>{closeLabel}</Button>}>
    {text}
  </ModalWindow>
);

interface ModalWindowProps {
  title: string;
  actions: React.ReactNode;
  children: React.ReactNode;
  onCancel: () => void;
}

const ModalWindow: React.FC<ModalWindowProps> = ({ title, actions, children, onCancel }) => {
  const titleId = useId();
  const windowRef = useRef<HTMLDivElement>(null);

  const isPressOnBackdrop = useRef(false);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    windowRef.current?.querySelector("button")?.focus();

    return () => opener?.focus();
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onCancel();
    } else if (event.key === "Tab") {
      wrapTabInside(event);
    }
  };

  // Quand un geste commence dans la fenêtre et finit sur le fond, ou l'inverse, le navigateur envoie aussi un clic au fond.
  // Seul un geste qui commence et finit sur le fond annule.
  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    isPressOnBackdrop.current = event.target === event.currentTarget;
  };

  const handleMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
    isPressOnBackdrop.current = isPressOnBackdrop.current && event.target === event.currentTarget;
  };

  // Un clic dans la fenêtre remonte aussi jusqu'au fond : seul un clic sur le fond annule.
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && isPressOnBackdrop.current) {
      onCancel();
    }
  };

  // La fenêtre est rendue dans body : un parent avec un filtre, une transformation ou un espacement ne la déplace pas.
  return createPortal(
    <div
      data-testid="modal-backdrop"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[70] flex overflow-y-auto bg-ink/60 p-edge"
    >
      <div
        ref={windowRef}
        role="dialog"
        // Un clic sur le texte donne le focus à la fenêtre : le focus ne va pas à la page derrière.
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        className={`m-auto w-full max-w-sm p-inside text-left font-body text-body text-ink ${BLOCK_CLASSES}`}
      >
        <h2 id={titleId} className="mb-between font-display text-heading">
          {title}
        </h2>
        <p>{children}</p>
        <div className="mt-between grid auto-cols-fr grid-flow-col gap-tight">{actions}</div>
      </div>
    </div>,
    document.body
  );
};

// Aux deux bouts de la fenêtre, Tab passe à l'autre bout : le focus ne va pas à la page derrière.
const wrapTabInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
  const controls = event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  const firstControl = controls[0];
  const lastControl = controls[controls.length - 1];
  const isAtStart = document.activeElement === firstControl || document.activeElement === event.currentTarget;

  if (event.shiftKey && isAtStart) {
    event.preventDefault();
    lastControl.focus();
  } else if (!event.shiftKey && document.activeElement === lastControl) {
    event.preventDefault();
    firstControl.focus();
  }
};
