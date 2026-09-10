import { cn, humanize, statusTone } from "@/lib";

export interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        statusTone(status),
        className,
      )}
    >
      {humanize(status)}
    </span>
  );
}
