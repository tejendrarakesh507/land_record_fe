import { useState } from "react";
import type { ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  BarChart3,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { canReview, isAdmin, useAuth } from "@/auth/AuthContext";
import { Button, Dialog, DialogContent } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib";
import type { User } from "@/api/auth";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** null = everyone; otherwise the role set that sees the link. */
  roles: ("reviewer" | "admin")[] | null;
}

const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: null },
  { to: "/records", label: "Records", icon: FileText, roles: null },
  { to: "/review", label: "Review Queue", icon: ClipboardCheck, roles: ["reviewer", "admin"] },
  { to: "/analytics", label: "Analytics", icon: BarChart3, roles: null },
  { to: "/admin", label: "Admin", icon: ShieldCheck, roles: ["admin"] },
];

function visibleNav(user: User | null): NavItem[] {
  return NAV.filter(
    (item) =>
      item.roles == null ||
      // reviewer+ gates admit reviewers via canReview; admin-only gates need isAdmin.
      (item.roles.includes("reviewer") ? canReview(user) : isAdmin(user)),
  );
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return cn(
    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
    isActive
      ? "bg-accent-soft font-medium text-accent-soft-ink"
      : "text-ink-2 hover:bg-surface-2 hover:text-ink",
  );
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          className={navLinkClass}
          onClick={onNavigate}
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function pageTitle(pathname: string): string {
  const item = NAV.find((n) => pathname === n.to || (n.to !== "/" && pathname.startsWith(n.to)));
  return item?.label ?? (pathname === "/" ? "Dashboard" : "Not found");
}

function Sidebar({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const { user } = useAuth();
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center gap-2.5 px-2 pb-8">
        <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
          <Landmark className="size-4" aria-hidden="true" />
        </span>
        <span className="font-display text-lg font-semibold text-ink">LandVault</span>
      </div>
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-ink-3">
        Workspace
      </p>
      <NavLinks items={items} onNavigate={onNavigate} />
      <div className="mt-auto flex items-center gap-2.5 border-t border-line px-3 pt-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-ink">
          {(user?.full_name ?? "?").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{user?.full_name ?? "Account"}</p>
          <p className="truncate text-xs capitalize text-ink-3">{user?.role ?? ""}</p>
        </div>
        <ThemeToggle className="ml-auto" />
      </div>
    </div>
  );
}

/** Fixed sidebar + topbar layout; sidebar collapses into a dialog drawer under lg. */
export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const items = visibleNav(user);

  async function signOut() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-dvh bg-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 bg-surface ring-1 ring-line lg:block">
        <Sidebar items={items} />
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-68">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-sm lg:px-8">
          <Button
            variant="ghost"
            size="sm"
            className="px-2 lg:hidden"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          <h1 className="font-display text-lg font-semibold text-ink">{pageTitle(pathname)}</h1>
          <div className="ml-auto">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" size="sm">
                  <span className="max-w-40 truncate">{user?.full_name ?? "Account"}</span>
                  <ChevronDown className="size-4 text-ink-3" aria-hidden="true" />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={6}
                  className="z-50 min-w-40 rounded-xl bg-surface p-1 shadow-pop ring-1 ring-line"
                >
                  <DropdownMenu.Item
                    onSelect={signOut}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-2 outline-none data-highlighted:bg-surface-2 data-highlighted:text-ink"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-5 lg:p-8">{children}</main>
      </div>

      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent
          title="Menu"
          className="left-0 top-0 h-dvh max-h-dvh w-72 translate-x-0 translate-y-0 rounded-none rounded-r-2xl"
        >
          <Sidebar items={items} onNavigate={() => setDrawerOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
