import React from "react";
import { FOCUS_CLASSES } from "./focusClasses";

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "disabled"> {
  label: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({ label, ...props }) => (
  <label className="flex items-center gap-tight font-body text-body text-ink">
    <span className="relative flex shrink-0">
      <input
        {...props}
        type="checkbox"
        className={`peer h-6 w-6 appearance-none rounded-sticker border-line border-ink bg-block shadow-hard-sm checked:bg-ink ${FOCUS_CLASSES}`}
      />
      <CheckMark />
    </span>
    {label}
  </label>
);

const CheckMark: React.FC = () => (
  <svg
    aria-hidden="true"
    data-testid="check-mark"
    viewBox="0 0 24 24"
    className="pointer-events-none absolute inset-0 hidden p-1 text-block peer-checked:block"
    fill="none"
    stroke="currentColor"
    strokeWidth="4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 13l4 4L19 7" />
  </svg>
);
