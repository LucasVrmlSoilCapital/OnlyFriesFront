import React from "react";
import { cva } from "class-variance-authority";

// Posée de travers sur le coin d'un bloc qui est positionné. Elle reste : c'est le statut de la commande.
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

export const PaidSticker: React.FC<{ animation: "played" | "none" }> = ({ animation }) => (
  <span className={paidStickerVariants({ animation })}>Payé</span>
);
