import { createContext, useContext, useState } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib";

/** Radix activates tabs on mousedown/keyboard only; clicks report here too. */
const ActivationContext = createContext<(value: string) => void>(() => {});

export type TabsProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Root>;

export function Tabs({ value, defaultValue, onValueChange, ...props }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value ?? internal;
  const change = (next: string) => {
    setInternal(next);
    onValueChange?.(next);
  };
  return (
    <ActivationContext.Provider value={change}>
      <TabsPrimitive.Root value={current} onValueChange={change} {...props} />
    </ActivationContext.Provider>
  );
}

export type TabsListProps = ComponentPropsWithoutRef<typeof TabsPrimitive.List>;

export function TabsList({ className, ...props }: TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn("inline-flex items-center gap-1 rounded-xl bg-surface-2 p-1", className)}
      {...props}
    />
  );
}

export type TabsTriggerProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>;

export function TabsTrigger({ value, onClick, className, ...props }: TabsTriggerProps) {
  const activate = useContext(ActivationContext);
  return (
    <TabsPrimitive.Trigger
      value={value}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) activate(value);
      }}
      className={cn(
        "rounded-lg px-3 py-1.5 text-sm font-medium text-ink-2 transition",
        "data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export type TabsContentProps = ComponentPropsWithoutRef<typeof TabsPrimitive.Content>;

export function TabsContent({ className, ...props }: TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={cn("pt-4 text-sm text-ink-2 focus-visible:outline-none", className)}
      {...props}
    />
  );
}
