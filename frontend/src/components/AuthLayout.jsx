import { LogoHex } from "./Icons";

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden bg-space">
      <div className="space-backdrop" aria-hidden="true" />
      <div className="aurora-field" aria-hidden="true" />

      <main className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center mb-7">
          <div className="flex items-center gap-3 mb-2">
            <LogoHex className="h-9 w-9" />
            <span className="font-display text-2xl font-bold tracking-tight text-ink">
              Taskboard
            </span>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
            Mission Control
          </p>
        </div>

        <section className="glass-panel rounded-2xl overflow-hidden shadow-2xl">
          <div className="modal-top-accent" aria-hidden="true" />
          <div className="p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
              {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
            </div>

            {children}

            {footer && <div className="mt-6 pt-5 border-t border-white/10 text-center text-sm text-muted">{footer}</div>}
          </div>
        </section>
      </main>
    </div>
  );
}
