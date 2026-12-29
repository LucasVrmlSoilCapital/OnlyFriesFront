import React, { useState } from "react";
import { Button, ModalWindow, TextLink } from "../design";
import { FOCUS_CLASSES } from "../design/focusClasses";

const TAMPERMONKEY_CHROME_URL = "https://chromewebstore.google.com/detail/dhdgffkkebhmkfjojejmpbldmpobfkfo";
const TAMPERMONKEY_FIREFOX_URL = "https://addons.mozilla.org/fr/firefox/addon/tampermonkey/";
// Le script est dans public/. Tampermonkey propose de l'installer parce que l'adresse finit par .user.js.
const FRITZY_USERSCRIPT_PATH = "/fritzy-prefill.user.js";

export const FritzySetupHelp: React.FC<{ linkLabel: string }> = ({ linkLabel }) => {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <TextLink onClick={() => setIsOpen(true)}>{linkLabel}</TextLink>
      {isOpen && (
        <ModalWindow
          title="Première commande sur Fritzy"
          width="wide"
          onCancel={close}
          actions={<Button onClick={close}>Fermer</Button>}
        >
          <p>
            Pour que le panier Fritzy se remplisse tout seul avec la commande, faites ces étapes une seule fois, sur un
            ordinateur.
          </p>
          <ol className="mt-between list-decimal space-y-between pl-section">
            <li>
              Installez Tampermonkey : ouvrez le lien de votre navigateur, cliquez sur «&nbsp;Ajouter à Google Chrome&nbsp;» ou
              «&nbsp;Ajouter à Firefox&nbsp;», puis confirmez dans la fenêtre qui s'affiche.
              <span className="flex flex-wrap gap-x-between">
                <NewTabLink href={TAMPERMONKEY_CHROME_URL}>Tampermonkey pour Chrome</NewTabLink>
                <NewTabLink href={TAMPERMONKEY_FIREFOX_URL}>Tampermonkey pour Firefox</NewTabLink>
              </span>
            </li>
            <li>
              Sur Chrome seulement (avec Firefox, passez à l'étape 3) : cliquez sur la pièce de puzzle en haut à droite,
              faites un clic droit sur Tampermonkey, choisissez «&nbsp;Gérer l'extension&nbsp;», puis activez «&nbsp;Autoriser les
              scripts utilisateur&nbsp;».
            </li>
            <li>
              Ouvrez le lien ci-dessous, puis cliquez sur «&nbsp;Installer&nbsp;» dans l'onglet qui s'ouvre.
              <span className="block">
                <NewTabLink href={FRITZY_USERSCRIPT_PATH}>Installer le script Fritzy</NewTabLink>
              </span>
            </li>
          </ol>
        </ModalWindow>
      )}
    </>
  );
};

const NewTabLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={`font-medium underline ${FOCUS_CLASSES}`}>
    {children}
  </a>
);
