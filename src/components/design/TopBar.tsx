import React, { Fragment, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cva } from "class-variance-authority";
import motion from "../../config/motion.json";
import { i18n } from "../../i18n";
import { AccountButton, type AccountButtonProps } from "./AccountButton";
import { BLOCK_CLASSES } from "./blockClasses";
import { FOCUS_CLASSES } from "./focusClasses";
import { STICKER_CLASSES } from "./stickerClasses";

const brandNameVariants = cva("font-display text-heading", {
  variants: {
    onPhone: {
      shown: "",
      hidden: "sr-only sm:not-sr-only",
    },
  },
});

const sessionBlockVariants = cva(`flex items-center gap-tight px-inside text-left ${BLOCK_CLASSES}`, {
  variants: {
    animation: {
      played: "motion-safe:animate-block-press",
      none: "",
    },
  },
});

// With reduced motion, the sticker only keeps the fade of its exit.
const copiedStickerVariants = cva(`absolute -bottom-3 -right-12 whitespace-nowrap shadow-hard-sm ${STICKER_CLASSES}`, {
  variants: {
    animation: {
      played: "animate-sticker-fade motion-safe:animate-sticker-pop-and-fade",
      none: "",
    },
  },
});

interface SessionInBar {
  code: string;
  onCopy: () => Promise<void> | void;
  isLinkInitiallyCopied?: boolean;
}

interface TopBarProps {
  onGoToStartPage: () => void;
  person?: AccountButtonProps;
  session?: SessionInBar;
}

export const getCopyLinkButtonName = (sessionCode: string): string =>
  i18n.t("common.topBar.copySessionLink", { code: sessionCode });

export const TopBar: React.FC<TopBarProps> = ({ person, session, onGoToStartPage }) => (
  <div className="font-body text-body text-ink">
    <header className="flex items-center gap-tight border-b-line border-ink bg-awning px-inside py-inside sm:px-edge">
      <Brand hasSession={Boolean(session)} onClick={onGoToStartPage} />
      {session && <SessionBlock {...session} />}
      {person && <AccountButton {...person} />}
    </header>
    <div aria-hidden="true" data-testid="awning-trim" className="h-6 bg-awning-trim bg-repeat-x"></div>
  </div>
);

// On a phone, the session code takes the place of the name, which a screen reader still reads.
const Brand: React.FC<{ hasSession: boolean; onClick: () => void }> = ({ hasSession, onClick }) => (
  <button type="button" onClick={onClick} className={`flex items-center gap-tight self-stretch px-tight ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}>
    <img src="/mascot/rest.svg" alt="" data-testid="top-bar-mascot" className="h-11 w-11" />
    <span className={brandNameVariants({ onPhone: hasSession ? "hidden" : "shown" })}>OnlyFries</span>
  </button>
);

const SessionBlock: React.FC<SessionInBar> = ({ code, onCopy, isLinkInitiallyCopied = false }) => {
  const { t } = useTranslation();
  const [isStickerShown, setIsStickerShown] = useState(isLinkInitiallyCopied);
  // Stays at 0 until something is copied: a block and a sticker shown from the start do not move.
  const [copyCount, setCopyCount] = useState(0);
  const stickerTimer = useRef<number>(undefined);
  const animation = copyCount > 0 ? "played" : "none";

  const handleCopy = async () => {
    try {
      await onCopy();
    } catch (error) {
      console.error("Copy failed:", error);
      return;
    }

    setIsStickerShown(true);
    setCopyCount((count) => count + 1);
    // A new click restarts the delay.
    window.clearTimeout(stickerTimer.current);
    stickerTimer.current = window.setTimeout(() => setIsStickerShown(false), motion.copiedStickerDurationMs);
  };

  return (
    <div className="flex">
      <button
        type="button"
        aria-label={getCopyLinkButtonName(code)}
        onClick={handleCopy}
        className={`relative flex rounded-block ${FOCUS_CLASSES}`}
      >
        {/* The key recreates the block and the sticker at each copy: their animations start over. */}
        <Fragment key={copyCount}>
          <span
            data-testid="session-block"
            className={sessionBlockVariants({ animation })}
          >
            <span className="flex flex-col">
              <span className="text-note">{t("common.topBar.session")}</span>
              <span className="font-display">{code}</span>
            </span>
            <CopyIcon />
          </span>
          {isStickerShown && <CopiedSticker animation={animation} />}
        </Fragment>
      </button>
      {/* The region stays in the page: a screen reader only announces changes in a region already there. */}
      <span role="status" className="sr-only">
        {isStickerShown ? t("common.topBar.copied") : ""}
      </span>
    </div>
  );
};

const CopyIcon: React.FC = () => (
  <svg aria-hidden="true" data-testid="copy-icon" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" />
  </svg>
);

// Tilted on the corner of the block. Hidden from screen readers, which hear the copy from the region next to it.
const CopiedSticker: React.FC<{ animation: "played" | "none" }> = ({ animation }) => {
  const { t } = useTranslation();

  return (
    <span aria-hidden="true" className={copiedStickerVariants({ animation })}>
      {t("common.topBar.copiedSticker")}
    </span>
  );
};
