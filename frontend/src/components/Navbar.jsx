import { IconLogout, LogoHex } from "./Icons";

export default function Navbar({ user, openCount, overdueCount, syncedLabel, onLogout }) {
  return (
    <header className="sticky top-0 z-30 glass-panel border-x-0 border-t-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2.5">
              <LogoHex className="h-8 w-8 shrink-0" />
              <div>
                <span className="font-display text-lg font-bold tracking-tight text-ink block leading-none">
                  Taskboard
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                  Command Grid
                </span>
              </div>
            </div>

            <div className="hidden md:block h-7 w-px bg-white/10" aria-hidden="true" />

            <p className="hidden md:block text-sm text-muted font-mono">
              <span className="text-ink font-semibold">{openCount}</span>{" "}
              {openCount === 1 ? "open task" : "open tasks"}
              <span className="mx-2 text-white/25">/</span>
              <span className={overdueCount > 0 ? "text-overdue font-semibold" : "text-done font-semibold"}>
                {overdueCount}
              </span>{" "}
              overdue
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5"
              aria-live="polite"
            >
              <span className="live-dot" aria-hidden="true" />
              <span className="font-mono text-[11px] font-semibold tracking-wider text-done">
                LIVE
              </span>
              <span className="font-mono text-[11px] text-muted hidden sm:inline">
                {syncedLabel}
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-cyan/30 to-violet/40 border border-white/15 flex items-center justify-center font-display text-xs font-bold text-ink">
                {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="text-sm font-medium text-ink max-w-[140px] truncate">
                {user?.name}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              aria-label="Log out"
            >
              <IconLogout className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div className="md:hidden pb-3 pt-0.5 flex items-center justify-between text-xs font-mono text-muted border-t border-white/5">
          <span>
            <strong className="text-ink">{openCount}</strong>{" "}
            {openCount === 1 ? "open task" : "open tasks"}
            {", "}
            <strong className={overdueCount > 0 ? "text-overdue" : "text-done"}>
              {overdueCount}
            </strong>{" "}
            overdue
          </span>
          <span>{syncedLabel}</span>
        </div>
      </div>
    </header>
  );
}
