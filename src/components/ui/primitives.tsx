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
} from 'lucide-react';

export function K3Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] shrink-0',
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M20 4L32.8 11.4V26.2L20 33.6L7.2 26.2V11.4L20 4Z"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M17.4 13.5H22.6V17.4H26.5V22.6H22.6V26.5H17.4V22.6H13.5V17.4H17.4V13.5Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3.5 border-b border-[var(--border-default)] pb-4 mb-5 sm:gap-4 sm:pb-5 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2 font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.14em] text-[var(--accent)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span>{eyebrow}</span>
        </div>
        <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {description}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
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
        'rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]',
        padding && 'p-3.5 sm:p-5',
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
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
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
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer whitespace-nowrap',
        size === 'sm' && 'h-9 px-3 text-xs min-h-[38px] sm:min-h-[36px]',
        size === 'md' && 'h-10 px-4 text-sm min-h-[42px]',
        size === 'lg' && 'h-11 px-5 text-sm min-h-[44px]',
        variant === 'primary' &&
          'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-semibold',
        variant === 'secondary' &&
          'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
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
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/40 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-[var(--text-muted)] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const fieldInputClass =
  'w-full min-h-[42px] sm:min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-2 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none';

export const fieldLabelClass =
  'block text-xs font-medium text-[var(--text-secondary)] mb-1.5';
