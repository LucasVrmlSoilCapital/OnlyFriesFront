import React, { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";
import { useFocusOnOpen, wrapTabInside } from "./dialogFocus";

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
    <p>{detail}</p>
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
    <p>{text}</p>
  </ModalWindow>
);

interface ModalWindowProps {
  title: string;
  summary?: React.ReactNode;
  actions: React.ReactNode;
  children: React.ReactNode;
  width?: keyof typeof WIDTH_CLASSES;
  onCancel: () => void;
}

const WIDTH_CLASSES = { narrow: "max-w-sm", wide: "max-w-2xl" };

/** A light window, with a title, a content and buttons. */
export const ModalWindow: React.FC<ModalWindowProps> = ({ title, summary, actions, children, width = "narrow", onCancel }) => {
  const titleId = useId();

  return (
    <ModalFrame
      aria-labelledby={titleId}
      className={`${WIDTH_CLASSES[width]} font-body text-ink ${BLOCK_CLASSES}`}
      onCancel={onCancel}
    >
      <h2 id={titleId} className="mb-between font-display text-heading">
        {title}
      </h2>
      {/* The padding keeps the focus outline visible: the scrolling would cut it. */}
      <div data-testid="modal-content" className="-m-1 min-h-0 overflow-y-auto p-1">
        {children}
      </div>
      {summary && <div className="mt-between">{summary}</div>}
      <div className="mt-between grid auto-cols-fr grid-flow-col gap-tight">{actions}</div>
    </ModalFrame>
  );
};

type AccessibleNameProps = { "aria-label": string } | { "aria-labelledby": string };

type ModalFrameProps = AccessibleNameProps & {
  className: string;
  children: React.ReactNode;
  onMouseDown?: React.MouseEventHandler<HTMLDivElement>;
  onCancel: () => void;
};

/** The frame of a window: the page is dimmed, the focus stays inside, Escape and a click on the backdrop cancel. */
export const ModalFrame: React.FC<ModalFrameProps> = ({ className, children, onMouseDown, onCancel, ...accessibleNameProps }) => {
  const windowRef = useRef<HTMLDivElement>(null);

  const isPressOnBackdrop = useRef(false);

  useFocusOnOpen(windowRef);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      // Escape closes this window only: a window open behind it does not hear the key.
      event.stopPropagation();
      onCancel();
    } else if (event.key === "Tab") {
      wrapTabInside(event);
    }
  };

  // When a gesture starts in the window and ends on the backdrop, or the reverse, the browser also sends a click to the backdrop.
  // Only a gesture that starts and ends on the backdrop cancels.
  const handleMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    isPressOnBackdrop.current = event.target === event.currentTarget;
  };

  const handleMouseUp = (event: React.MouseEvent<HTMLDivElement>) => {
    isPressOnBackdrop.current = isPressOnBackdrop.current && event.target === event.currentTarget;
  };

  // A click in the window also bubbles up to the backdrop: only a click on the backdrop cancels.
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && isPressOnBackdrop.current) {
      onCancel();
    }
  };

  // The window is rendered in body: a parent with a filter, a transform or a spacing does not move it.
  return createPortal(
    <div
      data-testid="modal-backdrop"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[70] flex overflow-y-auto bg-ink/60 p-edge"
    >
      <div
        {...accessibleNameProps}
        ref={windowRef}
        role="dialog"
        // A click on the text gives the focus to the window: the focus does not go to the page behind.
        tabIndex={-1}
        aria-modal="true"
        onKeyDown={handleKeyDown}
        onMouseDown={onMouseDown}
        className={`m-auto flex max-h-full w-full flex-col p-inside text-left text-body ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};
