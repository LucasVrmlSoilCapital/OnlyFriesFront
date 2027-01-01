import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ModalWindow, TextLink } from "../design";
import { FOCUS_CLASSES } from "../design/focusClasses";

const TAMPERMONKEY_CHROME_URL = "https://chromewebstore.google.com/detail/dhdgffkkebhmkfjojejmpbldmpobfkfo";
// The script is in public/. Tampermonkey offers to install it because the address ends with .user.js.
const FRITZY_USERSCRIPT_PATH = "/fritzy-prefill.user.js";

export const FritzySetupHelp: React.FC<{ linkLabel: string }> = ({ linkLabel }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <>
      <TextLink onClick={() => setIsOpen(true)}>{linkLabel}</TextLink>
      {isOpen && (
        <ModalWindow
          title={t("start.fritzyHelp.title")}
          width="wide"
          onCancel={close}
          actions={<Button onClick={close}>{t("common.close")}</Button>}
        >
          <p>{t("start.fritzyHelp.intro")}</p>
          <ol className="mt-between list-decimal space-y-between pl-section">
            <li>
              {t("start.fritzyHelp.installTampermonkeyStep")}
              <span className="flex flex-wrap gap-x-between">
                <NewTabLink href={TAMPERMONKEY_CHROME_URL}>{t("start.fritzyHelp.chromeLink")}</NewTabLink>
                <NewTabLink href={t("start.fritzyHelp.firefoxUrl")}>{t("start.fritzyHelp.firefoxLink")}</NewTabLink>
              </span>
            </li>
            <li>{t("start.fritzyHelp.allowScriptsStep")}</li>
            <li>
              {t("start.fritzyHelp.installScriptStep")}
              <span className="block">
                <NewTabLink href={FRITZY_USERSCRIPT_PATH}>{t("start.fritzyHelp.installScriptLink")}</NewTabLink>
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
