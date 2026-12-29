import React, { useState } from "react";
import { Button, ModalWindow } from "../design";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { HINT_ANSWER, WRONG_WORD_ANSWERS } from "./commandAnswers";

const SECRET_WORD = "bintje";
const HELP_WORD = "aide";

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
  const [wrongWordCount, setWrongWordCount] = useState(0);

  const answerWith = (answer: string) => {
    setLastExchange({ number: (lastExchange?.number ?? 0) + 1, typedText, answer });
    setTypedText("");
  };

  const answerWrongWord = () => {
    answerWith(WRONG_WORD_ANSWERS[wrongWordCount % WRONG_WORD_ANSWERS.length]);
    setWrongWordCount(wrongWordCount + 1);
  };

  const enterCommand = (event: React.FormEvent) => {
    event.preventDefault();
    const command = typedText.trim().toLowerCase();

    if (command === SECRET_WORD) {
      onSecretWord();
    } else if (command === HELP_WORD) {
      answerWith(HINT_ANSWER);
    } else if (command !== "") {
      answerWrongWord();
    }
  };

  return (
    <ModalWindow
      title={<span className="uppercase">Le passe-plat</span>}
      onCancel={onClose}
      actions={
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div data-testid="command-line-screen" className="rounded-block border-line border-ink bg-paper p-inside font-till">
        {/* La zone reste dans la fenêtre : un lecteur d'écran n'annonce que ce qui change dans une zone déjà là. */}
        <div role="status" className="break-words">
          {lastExchange && (
            // La clé recrée les deux lignes à chaque mot : une même réponse est annoncée à nouveau.
            <div key={lastExchange.number} className="space-y-tight pb-tight">
              <p>&gt; {lastExchange.typedText}</p>
              <p className="font-medium">{lastExchange.answer}</p>
            </div>
          )}
        </div>
        <form onSubmit={enterCommand} className="flex items-center gap-tight">
          <span aria-hidden="true">&gt;</span>
          <input
            aria-label="Votre message"
            value={typedText}
            onChange={(event) => setTypedText(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className={`w-full min-w-0 rounded-sticker bg-transparent ${FOCUS_CLASSES}`}
          />
        </form>
      </div>
    </ModalWindow>
  );
};
