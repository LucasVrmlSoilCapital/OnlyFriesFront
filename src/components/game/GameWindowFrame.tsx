import React, { useId } from "react";
import { createPortal } from "react-dom";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { wrapTabInside } from "../design/dialogFocus";
import { useTranslation } from "react-i18next";

interface GameWindowFrameProps {
  windowRef: React.RefObject<HTMLDivElement | null>;
  /** Ce qui suit le titre sur sa ligne. */
  besideTitle?: React.ReactNode;
  /** Les boutons du coin en haut à droite. */
  actions: React.ReactNode;
  /** Le contenu du cadre, sous la ligne du titre. */
  children: React.ReactNode;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
  /** La fenêtre se prépare sous l'indicateur de chargement : on ne la voit pas et on ne l'atteint pas. */
  isCovered?: boolean;
  /** La fenêtre couvre celle du jeu, qui assombrit déjà la page. */
  isOverGameWindow?: boolean;
}

export const GameWindowFrame: React.FC<GameWindowFrameProps> = ({ windowRef, besideTitle, actions, children, onContextMenu, isCovered = false, isOverGameWindow = false }) => {
  const { t } = useTranslation();
  const titleId = useId();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Tab") {
      wrapTabInside(event);
    }
  };

  return createPortal(
    <div
      className={`fixed inset-0 p-inside ${isOverGameWindow ? "z-[71]" : "z-[70] bg-ink/70"}`}
      onContextMenu={onContextMenu}
      inert={isCovered}
      aria-hidden={isCovered || undefined}
    >
      <div
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={`relative flex h-full w-full select-none flex-col gap-tight p-tight text-left font-body text-body text-ink focus:outline-none ${BLOCK_CLASSES}`}
      >
        <div className="flex min-h-[2.5rem] flex-wrap items-center gap-section pl-tight pr-28">
          <h2 id={titleId} className="font-display text-heading">
            {t("game.title")}
          </h2>
          {besideTitle}
        </div>
        <div data-testid="game-frame" className="relative min-h-0 flex-1 overflow-hidden rounded-block border-line border-ink bg-ink">
          {children}
        </div>
        {/* Après le cadre : à l'ouverture, le focus va à son premier contrôle, le bouton Jouer. */}
        <div className="absolute right-tight top-tight flex gap-tight">{actions}</div>
      </div>
    </div>,
    document.body,
  );
};
