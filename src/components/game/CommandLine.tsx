import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ModalFrame } from "../design";
import { SHAKE_CLASSES } from "../design/shakeClasses";
import { useTranslation } from "react-i18next";

const SECRET_WORD = "bintje";

interface CommandLineProps {
  onSecretWord: () => void;
  onClose: () => void;
}

export const CommandLine: React.FC<CommandLineProps> = ({ onSecretWord, onClose }) => {
  const { t } = useTranslation();
  const [typedText, setTypedText] = useState("");
  const [wrongWord, setWrongWord] = useState<string>();
  const fieldRef = useRef<HTMLInputElement>(null);

  // As in a terminal, a press beside the field does not remove the cursor.
  const keepCursorInField = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target !== fieldRef.current) {
      event.preventDefault();
      fieldRef.current?.focus();
    }
  };

  const refuseWord = (word: string) => {
    // The shake and the announcement only restart if the browser saw the previous word removed.
    flushSync(() => setWrongWord(undefined));
    // Reading a dimension forces the browser to take this removal into account.
    void fieldRef.current?.offsetWidth;
    setWrongWord(word);
    setTypedText("");
  };

  const enterCommand = (event: React.FormEvent) => {
    event.preventDefault();
    const command = typedText.trim();

    if (command.toLowerCase() === SECRET_WORD) {
      onSecretWord();
    } else if (command !== "") {
      refuseWord(command);
    }
  };

  const shakeClasses = wrongWord === undefined ? "" : SHAKE_CLASSES;

  return (
    <ModalFrame
      aria-label={t("game.commandLine.label")}
      className={`min-h-48 max-w-2xl rounded-block bg-ink font-till text-paper ${shakeClasses}`}
      onMouseDown={keepCursorInField}
      onCancel={onClose}
    >
      {/* The area stays in the window: a screen reader only announces what changes in an area already there. */}
      <div role="status" className="sr-only">
        {wrongWord !== undefined && (
          <p>{t("game.commandLine.unknownCommand", { command: wrongWord })}</p>
        )}
      </div>
      <form onSubmit={enterCommand} className="flex items-center gap-tight">
        <span aria-hidden="true">&gt;</span>
        <input
          ref={fieldRef}
          aria-label={t("game.commandLine.fieldLabel")}
          value={typedText}
          onChange={(event) => setTypedText(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="w-full min-w-0 bg-transparent caret-paper outline-none"
        />
      </form>
    </ModalFrame>
  );
};
