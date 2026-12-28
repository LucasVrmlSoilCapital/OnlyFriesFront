import React from "react";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva("inline-block rounded-sticker border-line border-ink px-tight font-body text-note font-medium", {
  variants: {
    variant: {
      ok: "bg-ok text-white",
      alert: "bg-alert text-white",
      neutral: "bg-block text-ink",
      empty: "border-dashed bg-transparent text-ink",
    },
  },
});

interface BadgeProps {
  variant: NonNullable<VariantProps<typeof badgeVariants>["variant"]>;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ variant, children }) => (
  <span className={badgeVariants({ variant })}>{children}</span>
);
