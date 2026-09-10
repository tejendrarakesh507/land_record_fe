import { useId } from "react";
import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "@/lib";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ label, error, id, className, ref, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="w-full">
      {label != null ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={cn(
          "h-10 w-full rounded-lg bg-surface px-3 text-sm text-ink ring-1 ring-line-strong outline-none transition placeholder:text-ink-3 focus:ring-2 focus:ring-accent disabled:cursor-not-allowed disabled:bg-surface-2",
          error ? "ring-bad focus:ring-bad" : null,
          className,
        )}
        {...props}
      />
      {error ? <p className="mt-1 text-xs text-bad">{error}</p> : null}
    </div>
  );
}
