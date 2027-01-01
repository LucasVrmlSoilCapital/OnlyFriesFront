import React from "react";
import { useTranslation } from "react-i18next";
import { cva } from "class-variance-authority";

// The paid sticker is tilted on the corner of its parent block, which needs the class `relative`.
// It stays shown, because it gives the status of the order.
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

export const PaidSticker: React.FC<PaidStickerProps> = ({ animation }) => {
  const { t } = useTranslation();

  return <span className={paidStickerVariants({ animation })}>{t("common.paid")}</span>;
};
