import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { LoadingSpinner } from "./LoadingSpinner";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-tight border-line border-ink font-display shadow-hard-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
  {
    variants: {
      variant: {
        main: "bg-action text-white",
        secondary: "bg-block text-ink",
        disabled: "bg-disabled text-disabled-ink",
      },
      shape: {
        block: "rounded-block px-between py-inside text-body",
        round: "h-10 w-10 shrink-0 rounded-full text-heading",
      },
    },
  }
);

// L'appelant désactive le bouton avec l'attribut disabled, jamais avec variant.
type ButtonKind = Exclude<VariantProps<typeof buttonVariants>["variant"], "disabled" | null>;

interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  variant?: ButtonKind;
  shape?: NonNullable<VariantProps<typeof buttonVariants>["shape"]>;
  busy?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "main",
  shape = "block",
  busy,
  disabled,
  children,
  ...props
}) => (
  <button
    {...props}
    disabled={disabled || busy}
    className={buttonVariants({ variant: disabled ? "disabled" : variant, shape })}
  >
    {busy && <LoadingSpinner />}
    {children}
  </button>
);
