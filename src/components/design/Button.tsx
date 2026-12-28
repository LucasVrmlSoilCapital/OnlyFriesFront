import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoadingSpinner } from "./LoadingSpinner";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-tight rounded-block border-line border-ink px-between py-inside font-display text-body shadow-hard-sm",
  {
    variants: {
      variant: {
        main: "bg-action text-white",
        secondary: "bg-block text-ink",
        disabled: "bg-disabled text-disabled-ink",
      },
    },
  }
);

// L'appelant désactive le bouton avec l'attribut disabled, jamais avec variant.
type ButtonKind = Exclude<VariantProps<typeof buttonVariants>["variant"], "disabled" | null>;

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  variant?: ButtonKind;
  busy?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ variant = "main", busy, disabled, children, ...props }) => (
  <button {...props} disabled={disabled || busy} className={buttonVariants({ variant: disabled ? "disabled" : variant })}>
    {busy && <LoadingSpinner />}
    {children}
  </button>
);
