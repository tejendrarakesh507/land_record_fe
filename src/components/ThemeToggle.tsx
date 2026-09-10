import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib";

const STORAGE_KEY = "landvault-theme";

/** Current theme, derived once from the class the inline <head> script set. */
function currentTheme(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/**
 * Light/dark switch. The initial class is set pre-paint by the inline script
 * in index.html; this toggles it, persists the choice, and re-renders the icon.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<"light" | "dark">(currentTheme);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — the class still applies for this session */
    }
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Light theme" : "Dark theme"}
      className={cn(
        "flex size-8 items-center justify-center rounded-lg text-ink-2 transition",
        "hover:bg-surface-2 hover:text-ink",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
