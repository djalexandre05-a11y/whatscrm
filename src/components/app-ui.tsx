import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-3 border-b border-white/[0.06] bg-[#0f1d38]/80 px-6 py-4 backdrop-blur-md sm:flex-row sm:items-center">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-50">{title}</h1>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </header>
  );
}

const ACCENTS: Record<string, string> = {
  emerald:
    "text-emerald-300 bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 ring-1 ring-inset ring-emerald-400/15",
  sky: "text-sky-300 bg-gradient-to-br from-sky-500/15 to-sky-500/5 ring-1 ring-inset ring-sky-400/15",
  violet:
    "text-violet-300 bg-gradient-to-br from-violet-500/15 to-violet-500/5 ring-1 ring-inset ring-violet-400/15",
  amber:
    "text-amber-300 bg-gradient-to-br from-amber-500/15 to-amber-500/5 ring-1 ring-inset ring-amber-400/15",
};

export function StatCard({
  label,
  value,
  icon,
  accent = "emerald",
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  accent?: keyof typeof ACCENTS | string;
}) {
  const a = ACCENTS[accent] ?? ACCENTS.emerald;
  return (
    <div className="premium-card group p-5">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-label">{label}</span>
          <div className="mt-3 text-3xl font-bold tracking-tight text-slate-50">{value}</div>
        </div>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${a}`}
        >
          {icon}
        </span>
      </div>
    </div>
  );
}

export function Card({
  title,
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="premium-card p-5">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between">
          {title && (
            <h2 className="text-sm font-semibold tracking-tight text-slate-200">{title}</h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="grid flex-1 place-items-center p-10 text-center">
      <div className="fade-in">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 text-emerald-300 ring-1 ring-inset ring-emerald-400/15">
          {icon}
        </div>
        <h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-100">{title}</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}
