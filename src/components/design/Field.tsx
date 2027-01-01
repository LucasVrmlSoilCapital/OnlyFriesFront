import React, { useId } from "react";
import { cva } from "class-variance-authority";

const inputVariants = cva(
  "w-full rounded-block border-line bg-block p-inside shadow-hard-sm focus:outline focus:outline-2 focus:outline-offset-0 focus:outline-ink disabled:bg-disabled disabled:text-disabled-ink",
  {
    variants: {
      variant: {
        default: "border-ink",
        error: "border-alert",
      },
    },
  }
);

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "id" | "className"> {
  label: string;
  hint?: string;
  error?: string;
}

export const Field: React.FC<FieldProps> = ({ label, hint, error, ...props }) => {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const descriptionIds = [hint && hintId, error && errorId].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col items-start gap-tight font-body text-body text-ink">
      <label htmlFor={inputId} className="font-medium">
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-describedby={descriptionIds || undefined}
        aria-invalid={Boolean(error)}
        className={inputVariants({ variant: error ? "error" : "default" })}
      />
      {hint && (
        <p id={hintId} className="text-note">
          {hint}
        </p>
      )}
      {error && (
        // The message is white on an alert background, because alert is never used as a text color on a page.
        <p id={errorId} role="alert" className="rounded-sticker bg-alert px-tight text-note text-white">
          {error}
        </p>
      )}
    </div>
  );
};
