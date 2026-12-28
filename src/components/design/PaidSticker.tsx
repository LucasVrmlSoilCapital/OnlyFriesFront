import React from "react";
import { cva } from "class-variance-authority";

// La pastille « Payé » est posée de travers sur le coin de son bloc parent, qui doit avoir la classe `relative`.
// Elle reste affichée, car elle donne le statut de la commande.
const paidStickerVariants = cva(
  "absolute -right-2 -top-4 z-10 -rotate-6 rounded-sticker border-line border-ink bg-ok px-inside font-display text-heading uppercase text-white shadow-hard-sm",
  {
    variants: {
      animation: {
        played: "motion-safe:animate-sticker-pop",
        none: "",
      },
    },
  }
);

interface PaidStickerProps {
  animation: "played" | "none";
}

export const PaidSticker: React.FC<PaidStickerProps> = ({ animation }) => (
  <span className={paidStickerVariants({ animation })}>Payé</span>
);
