import React, { useState } from "react";
import { Button, ModalWindow } from "../design";
import { HINT_ANSWER, WRONG_WORD_ANSWERS } from "./commandAnswers";

const SECRET_WORD = "bintje";
const HELP_WORD = "aide";

interface Exchange {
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
    setLastExchange({ typedText, answer });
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
      title="Le passe-plat"
      onCancel={onClose}
      actions={
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      <div role="status">
        {lastExchange && (
          <>
            <p>&gt; {lastExchange.typedText}</p>
            <p>{lastExchange.answer}</p>
          </>
        )}
      </div>
      <form onSubmit={enterCommand}>
        <input aria-label="Votre message" value={typedText} onChange={(event) => setTypedText(event.target.value)} />
      </form>
    </ModalWindow>
  );
};
