import type { ReactNode } from "react";
import { cn } from "@/lib";

export interface CardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Card({ title, action, children, className, bodyClassName }: CardProps) {
  const hasHeader = title != null || action != null;
  return (
    <section className={cn("rounded-2xl bg-surface shadow-card ring-1 ring-line", className)}>
      {hasHeader ? (
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
          {action}
        </div>
      ) : null}
      <div className={cn("p-6", bodyClassName)}>{children}</div>
    </section>
  );
}
