import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export interface DialogContentProps {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  showClose?: boolean;
}

/**
 * Radix Dialog content: closes on Esc and overlay click (Radix defaults).
 * Title is required for a11y — falls back to a visually hidden one.
 */
export function DialogContent({
  title,
  description,
  children,
  className,
  showClose = true,
}: DialogContentProps) {
  const hasHeader = title != null || description != null;
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-surface p-6 shadow-pop ring-1 ring-line focus:outline-none",
          className,
        )}
      >
        <DialogPrimitive.Title
          className={cn("font-display text-lg font-semibold text-ink", title == null && "sr-only")}
        >
          {title ?? "Dialog"}
        </DialogPrimitive.Title>
        {description != null ? (
          <DialogPrimitive.Description className="mt-1 text-sm text-ink-2">
            {description}
          </DialogPrimitive.Description>
        ) : null}
        <div className={cn(hasHeader && "mt-5")}>{children}</div>
        {showClose ? (
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute right-4 top-4 rounded-md p-1 text-ink-3 transition hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X className="size-4" aria-hidden="true" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
