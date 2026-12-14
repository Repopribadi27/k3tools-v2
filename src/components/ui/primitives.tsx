import React from 'react';
import { cn } from '@/lib/utils';
import type { RiskCategory } from '@/types/hse';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export function K3Logo({ className = 'h-9 w-9' }: { className?: string }) {
  // Lambang K3 PATEN (Kepmenaker): roda gigi 11 gerigi hijau #2FBF71,
  // cakram putih, palang hijau. Warna & bentuk TIDAK mengikuti tema —
  // dilarang diubah. Lihat DESIGN.md.
  const teeth = Array.from({ length: 11 }, (_, i) => (i * 360) / 11);
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('shrink-0', className)}
      role="img"
      aria-label="Lambang Keselamatan dan Kesehatan Kerja (K3)"
    >
      <circle cx="24" cy="24" r="18.4" fill="#2FBF71" />
      {teeth.map((deg) => (
        <rect
          key={deg}
          x="22.05"
          y="1.1"
          width="3.9"
          height="6.6"
          rx="0.9"
          fill="#2FBF71"
          transform={`rotate(${deg} 24 24)`}
        />
      ))}
      <circle cx="24" cy="24" r="12.2" fill="#FFFFFF" />
      <path
        d="M21 14.8h6v6.2h6.2v6H27v6.2h-6V27h-6.2v-6H21z"
        fill="#2FBF71"
      />
    </svg>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
}) {
  return (
    <div className="k3-enter k3-hero flex flex-col gap-3.5 pb-4 mb-4 sm:gap-4 sm:pb-5 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3.5 min-w-0">
        {Icon && (
          <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/22 bg-white/12 text-white backdrop-blur-md shadow-sm mt-0.5">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] sm:text-[10.5px] uppercase tracking-[0.14em] text-white/90 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
            <span>{eyebrow}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-white sm:text-[34px] sm:leading-[1.12]">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-xs sm:text-sm text-white/80 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
      {actions && (
        <div className="k3-hood-actions flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function Panel({
  children,
  className,
  padding = true,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <section
      className={cn(
        'rounded-[24px] border border-[var(--border-default)] bg-[image:var(--surface-grad)] shadow-[var(--shadow-card)] k3-panel-in k3-panel-lift',
        padding && 'p-4 sm:p-6',
        className
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  subtitle,
  icon: Icon,
  right,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
            <Icon className="h-4 w-4" />
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="h-4 w-[3px] shrink-0 rounded-full bg-[var(--accent)]"
          />
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {right && (
        <div className="flex max-w-full min-w-0 items-center gap-2">{right}</div>
      )}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.96] disabled:opacity-50 disabled:pointer-events-none cursor-pointer whitespace-nowrap',
        size === 'sm' && 'h-9 px-3 text-xs min-h-[38px] sm:min-h-[36px]',
        size === 'md' && 'h-10 px-4 text-sm min-h-[42px]',
        size === 'lg' && 'h-11 px-5 text-sm min-h-[44px]',
        variant === 'primary' &&
          'bg-[image:var(--btn-grad)] text-[var(--accent-fg)] shadow-[0_1px_2px_rgba(0,0,0,0.2)] hover:brightness-105 border border-transparent k3-sheen',
        variant === 'secondary' &&
          'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-subtle)]',
        variant === 'ghost' &&
          'bg-transparent text-[var(--text-secondary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
        variant === 'danger' &&
          'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border border-[var(--status-danger)]/30 hover:bg-[var(--status-danger)]/20',
        className
      )}
    >
      {children}
    </button>
  );
}

export function RiskBadge({ category }: { category: RiskCategory | string }) {
  const styles: Record<string, { cls: string; Icon: typeof Info }> = {
    Rendah: {
      cls: 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/25',
      Icon: CheckCircle2,
    },
    Sedang: {
      cls: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/25',
      Icon: Info,
    },
    Tinggi: {
      cls: 'bg-[var(--status-high-bg)] text-[var(--status-high)] border-[var(--status-high)]/30',
      Icon: AlertTriangle,
    },
    Ekstrim: {
      cls: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/35',
      Icon: AlertOctagon,
    },
  };
  const cfg = styles[category] || styles.Sedang;
  const Icon = cfg.Icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap',
        cfg.cls
      )}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'ok' | 'warn' | 'high' | 'danger' | 'info' | 'neutral';
}) {
  const toneCls: Record<string, string> = {
    ok: 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/25',
    warn: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/25',
    high: 'bg-[var(--status-high-bg)] text-[var(--status-high)] border-[var(--status-high)]/30',
    danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/30',
    info: 'bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info)]/25',
    neutral:
      'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap',
        toneCls[tone]
      )}
    >
      {label}
    </span>
  );
}

export function DueCountdownBadge({ days }: { days: number | null }) {
  if (days === null) {
    return <span className="text-xs text-[var(--text-muted)]">–</span>;
  }
  if (days < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger)]/35 bg-[var(--status-danger-bg)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--status-danger)] whitespace-nowrap">
        <ShieldAlert className="h-3 w-3" />
        Lewat {Math.abs(days)} hari
      </span>
    );
  }
  if (days <= 30) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-high)]/30 bg-[var(--status-high-bg)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--status-high)] whitespace-nowrap">
        <Clock className="h-3 w-3" />
        {days} hari lagi
      </span>
    );
  }
  if (days <= 90) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warn)]/25 bg-[var(--status-warn-bg)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--status-warn)] whitespace-nowrap">
        {days} hari lagi
      </span>
    );
  }
  return (
    <span className="font-mono text-xs text-[var(--status-ok)] whitespace-nowrap">
      {days} hari lagi
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon,
  tone = 'neutral',
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'neutral' | 'positive';
}) {
  const positive = tone === 'positive';
  const ShownIcon = Icon ?? (positive ? ShieldCheck : undefined);
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border px-6 py-10 text-center shadow-[var(--shadow-card)]',
        positive
          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]/40'
          : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40'
      )}
    >
      <div
        aria-hidden="true"
        className="k3-dot-matrix pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_65%_65%_at_50%_38%,black,transparent)]"
      />
      {ShownIcon && (
        <div
          className={cn(
            'relative mb-3 flex h-12 w-12 items-center justify-center rounded-xl border',
            positive
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
          )}
        >
          <ShownIcon className="h-[22px] w-[22px]" />
        </div>
      )}
      <h3 className="relative text-sm font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="relative mt-1 max-w-md text-xs text-[var(--text-muted)] leading-relaxed">
        {description}
      </p>
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  );
}

export function UrgencyBar({ days }: { days: number | null }) {
  if (days === null) return null;
  const pct =
    days < 0 ? 100 : Math.max(6, Math.min(100, 100 - (days / 90) * 100));
  const color =
    days < 2
      ? 'var(--status-danger)'
      : days <= 7
        ? 'var(--status-warn)'
        : 'var(--status-ok)';
  return (
    <div
      className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
      role="presentation"
    >
      <div
        className="k3-fill h-full rounded-full"
        style={{
          width: `${pct}%`,
          backgroundColor: color,
          backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, white), ${color})`,
        }}
      />
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'k3-shimmer rounded-xl bg-[var(--bg-elevated)]',
        className
      )}
      aria-hidden="true"
    />
  );
}

export function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
      <SkeletonBlock className="h-3 w-24" />
      <SkeletonBlock className="mt-3 h-8 w-20" />
      <SkeletonBlock className="mt-3 h-3 w-32" />
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-[var(--border-default)]"
      aria-hidden="true"
    >
      <SkeletonBlock className="h-9 w-full rounded-none" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex h-10 items-center gap-3 border-t border-[var(--border-default)] px-3"
        >
          <SkeletonBlock className="h-3 w-16 shrink-0" />
          <SkeletonBlock className="h-3 w-[42%]" />
          <SkeletonBlock className="ml-auto h-3 w-24 shrink-0" />
          <SkeletonBlock className="h-3 w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export const fieldInputClass =
  'w-full min-h-[42px] sm:min-h-[38px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--ring-soft)]';

export const fieldLabelClass =
  'block text-xs font-medium text-[var(--text-secondary)] mb-1.5';
