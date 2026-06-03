import Link from "next/link";
import { BarChart3, CreditCard, History, LayoutDashboard, LockKeyhole, Settings, Zap } from "lucide-react";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { isAdminEmail } from "@/lib/config";
import type { AppUser } from "@/lib/app-data";
import type { UsageSummary } from "@/lib/types";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/usage", label: "Usage", icon: BarChart3 }
];

type AppShellProps = {
  children: React.ReactNode;
  user: AppUser;
  usage?: UsageSummary;
  /** Remove main padding and fill height (dashboard chat layout). */
  flush?: boolean;
};

export function AppShell({ children, user, usage, flush = false }: AppShellProps) {
  const isAdmin = isAdminEmail(user.email);
  const isFree = !usage || usage.plan === "free";
  const totalCredits = usage ? usage.proDailyCredits + usage.creditBalance : 0;
  const used = usage ? (isFree ? usage.runsToday : usage.creditsToday) : 0;
  const limit = usage ? (isFree ? usage.freeRunLimit : totalCredits) : 1;
  const percent = limit === 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const limitText = usage
    ? isFree
      ? `${usage.runsToday}/${usage.freeRunLimit} run today`
      : `${usage.creditsToday.toLocaleString()}/${totalCredits.toLocaleString()} credits used`
    : "–";

  return (
    <div className="grid min-h-screen bg-canvas text-ink dark:bg-night dark:text-zinc-100 lg:grid-cols-[292px_minmax(0,1fr)]">
      <aside className="flex flex-col border-r-2 border-line bg-sidebar p-4 text-zinc-100 lg:sticky lg:top-0 lg:h-screen dark:border-night-line">
        <Link href="/dashboard" className="flex items-center gap-3 rounded-2xl border-2 border-sidebar-border bg-sidebar-hover px-4 py-4 shadow-[0_14px_36px_rgba(0,0,0,0.18)] hover:-translate-y-0.5">
          <span className="grid h-11 w-11 place-items-center rounded-2xl border-2 border-sidebar-border bg-forest text-base font-black text-white">S</span>
          <div>
            <strong className="block text-lg leading-tight text-white">SureAI</strong>
            <span className="font-mono text-xs text-zinc-400">Model Hub</span>
          </div>
        </Link>

        <nav className="mt-7 grid gap-2">
          {navItems.map((item) => (
            <Link
              className="flex items-center gap-3 rounded-2xl border-2 border-transparent px-4 py-3 text-base font-bold text-zinc-300 hover:border-sidebar-border hover:bg-sidebar-hover hover:text-white"
              href={item.href}
              key={item.href}
            >
              <item.icon className="h-5 w-5 text-zinc-500" />
              {item.label}
            </Link>
          ))}
          {isAdmin ? (
            <Link
              className="flex items-center gap-3 rounded-2xl border-2 border-transparent px-4 py-3 text-base font-bold text-zinc-300 hover:border-sidebar-border hover:bg-sidebar-hover hover:text-white"
              href="/admin"
            >
              <Settings className="h-5 w-5 text-zinc-500" />
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="mt-auto space-y-4">
          {/* ── Subscription card ── */}
          <div className="rounded-2xl border-2 border-sidebar-border bg-sidebar-hover p-4 shadow-[0_14px_36px_rgba(0,0,0,0.16)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Subscription</span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  isFree
                    ? "border border-sidebar-border bg-zinc-700 text-zinc-300"
                    : "border border-sidebar-border bg-forest text-white"
                }`}
              >
                {usage?.plan ?? "free"}
              </span>
            </div>

            {/* Usage bar */}
            <div className="mt-4">
              <div className="h-2.5 w-full rounded-full bg-white/10">
                <div
                className="h-2.5 rounded-full bg-forest transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-zinc-500">{limitText}</p>
            </div>

            {isFree && (
              <Link
                href="/dashboard/billing"
                className="mt-4 flex items-center justify-center gap-2 rounded-full border-2 border-sidebar-border bg-forest px-4 py-2.5 text-sm font-black text-white hover:bg-moss"
              >
                <Zap className="h-4 w-4" />
                Upgrade to Pro
              </Link>
            )}

            {!isFree && (
              <Link
                href="/dashboard/billing"
                className="mt-4 flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300"
              >
                <CreditCard className="h-4 w-4" />
                Manage billing
              </Link>
            )}
          </div>

          {/* ── User / sign-out ── */}
          <div className="rounded-2xl border-2 border-sidebar-border bg-sidebar-hover p-4">
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <LockKeyhole className="h-4 w-4" />
              Signed in
            </div>
            <p className="mt-2 truncate text-base text-zinc-300">{user.email}</p>
          </div>

          <form action="/logout" method="post">
            <button className="w-full rounded-2xl border-2 border-transparent px-4 py-3 text-left text-base font-bold text-zinc-400 hover:border-sidebar-border hover:bg-sidebar-hover hover:text-white" type="submit">
              Log out
            </button>
          </form>

          {/* Theme toggle tucked at bottom */}
          <div className="flex justify-center pb-1">
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <main className={`min-w-0 bg-canvas dark:bg-night ${flush ? "flex h-screen flex-col overflow-hidden" : ""}`}>
        <div className={flush ? "flex min-h-0 flex-1 flex-col" : "px-4 pb-8 pt-6 lg:px-8"}>{children}</div>
      </main>
    </div>
  );
}
