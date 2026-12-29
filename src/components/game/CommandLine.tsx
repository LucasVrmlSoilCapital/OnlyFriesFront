import React, { useRef, useState } from "react";
import { ModalFrame } from "../design";

const SECRET_WORD = "bintje";
const UNKNOWN_COMMAND_ANSWER = "commande introuvable";

interface Exchange {
  number: number;
  typedText: string;
  answer: string;
}

interface CommandLineProps {
  onSecretWord: () => void;
  onClose: () => void;
}

export const CommandLine: React.FC<CommandLineProps> = ({ onSecretWord, onClose }) => {
  const [typedText, setTypedText] = useState("");
  const [lastExchange, setLastExchange] = useState<Exchange>();
  const fieldRef = useRef<HTMLInputElement>(null);

  // Comme dans un terminal, un appui à côté du champ n'enlève pas le curseur.
  const keepCursorInField = (event: React.MouseEvent) => {
    if (event.target !== fieldRef.current) {
      event.preventDefault();
      fieldRef.current?.focus();
    }
  };

  const answerUnknownCommand = (command: string) => {
    const answer = `${UNKNOWN_COMMAND_ANSWER} : ${command}`;
    setLastExchange({ number: (lastExchange?.number ?? 0) + 1, typedText, answer });
    setTypedText("");
  };

  const enterCommand = (event: React.FormEvent) => {
    event.preventDefault();
    const command = typedText.trim();

    if (command.toLowerCase() === SECRET_WORD) {
      onSecretWord();
    } else if (command !== "") {
      answerUnknownCommand(command);
    }
  };

  return (
    <ModalFrame
      aria-label="Ligne de commande"
      className="min-h-48 max-w-2xl overflow-y-auto break-words rounded-block bg-ink font-till text-paper"
      onMouseDown={keepCursorInField}
      onCancel={onClose}
    >
      {/* La zone reste dans la fenêtre : un lecteur d'écran n'annonce que ce qui change dans une zone déjà là. */}
      <div role="status">
        {lastExchange && (
          // La clé recrée les deux lignes à chaque mot : une même réponse est annoncée à nouveau.
          <div key={lastExchange.number}>
            <p>&gt; {lastExchange.typedText}</p>
            <p>{lastExchange.answer}</p>
          </div>
        )}
      </div>
      <form onSubmit={enterCommand} className="flex items-center gap-tight">
        <span aria-hidden="true">&gt;</span>
        <input
          ref={fieldRef}
          aria-label="Commande"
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
