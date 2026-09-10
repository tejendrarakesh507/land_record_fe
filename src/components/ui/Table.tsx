import type { HTMLAttributes, ReactNode, TdHTMLAttributes } from "react";
import { cn } from "@/lib";

export interface TableProps {
  head: string[];
  children: ReactNode;
  className?: string;
}

export function Table({ head, children, className }: TableProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full text-sm", className)}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={`${h}-${i}`}
                scope="col"
                className="border-b border-line bg-surface-2 px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-ink-3"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export type TrProps = HTMLAttributes<HTMLTableRowElement>;

export function Tr({ className, ...props }: TrProps) {
  return <tr className={cn("border-b border-line/70 transition-colors hover:bg-surface-2/60", className)} {...props} />;
}

export type TdProps = TdHTMLAttributes<HTMLTableCellElement>;

export function Td({ className, ...props }: TdProps) {
  return <td className={cn("px-4 py-3 text-ink-2", className)} {...props} />;
}
