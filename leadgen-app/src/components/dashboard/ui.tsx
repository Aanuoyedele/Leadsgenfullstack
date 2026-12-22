import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { BarcodeBars } from './charts';

/* Shared building blocks so every dashboard page matches the overview:
   grey canvas, white 22px cards, Outfit with a serif accent word, 12px buttons. */

export const GREEN = '#375F44';
export const ORANGE = '#E4562E';
export const SAGE = '#6E9B78';
export const FOREST = '#223B2A';
export const AVATAR_COLORS = [GREEN, ORANGE, SAGE, '#C9876C', FOREST];

/** Page wrapper: mobile gets padding; on desktop the layout already pads. */
export function Page({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`space-y-4 p-4 lg:p-0 ${className}`}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  /** Word rendered in the serif italic accent, appended after the title. */
  accent?: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pt-1 pb-1">
      <div className="min-w-0">
        {eyebrow && <p className="text-[13px] text-black/50">{eyebrow}</p>}
        <h1 className="text-[26px] sm:text-[30px] font-medium leading-tight tracking-tight text-[#141a16]">
          {title}
          {accent && (
            <>
              {' '}
              <span className="accent-serif">{accent}</span>
            </>
          )}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] text-black/55">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  children,
  className = '',
  as: Tag = 'section',
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article';
}) {
  return (
    <Tag className={`rounded-[22px] bg-white p-5 shadow-[0_1px_2px_rgba(20,26,22,0.04)] ${className}`}>
      {children}
    </Tag>
  );
}

export function PanelTitle({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[15px] text-black/70">{title}</p>
        {hint && <p className="mt-0.5 text-[12px] text-black/45">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function IconBubble({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1f3ef] text-black/60">
      {children}
    </span>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: 'Completed', cls: 'bg-[rgba(55,95,68,0.1)] text-[#375F44]' },
  running: { label: 'Running', cls: 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]' },
  processing: { label: 'Processing', cls: 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]' },
  queued: { label: 'Queued', cls: 'bg-black/5 text-black/60' },
  pending: { label: 'Pending', cls: 'bg-black/5 text-black/60' },
  paused: { label: 'Paused', cls: 'bg-[rgba(154,111,22,0.12)] text-[#9a6f16]' },
  failed: { label: 'Failed', cls: 'bg-red-50 text-red-600' },
  canceled: { label: 'Canceled', cls: 'bg-black/5 text-black/50' },
};

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: 'bg-black/5 text-black/60' };
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${s.cls}`}>
      {(status === 'running' || status === 'processing') && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      )}
      {s.label}
    </span>
  );
}

/** Round icon button used for row actions. */
export function IconButton({
  onClick,
  href,
  label,
  tone = 'neutral',
  children,
  disabled,
}: {
  onClick?: () => void;
  href?: string;
  label: string;
  tone?: 'neutral' | 'green' | 'orange' | 'red' | 'dark';
  children: React.ReactNode;
  disabled?: boolean;
}) {
  const tones = {
    neutral: 'bg-[#f1f3ef] text-black/60 hover:text-black',
    green: 'bg-[rgba(55,95,68,0.1)] text-[#375F44] hover:bg-[rgba(55,95,68,0.16)]',
    orange: 'bg-[rgba(228,86,46,0.1)] text-[#E4562E] hover:bg-[rgba(228,86,46,0.16)]',
    red: 'bg-red-50 text-red-600 hover:bg-red-100',
    dark: 'bg-[#141a16] text-white hover:bg-black',
  };
  const cls = `flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition disabled:opacity-50 ${tones[tone]}`;
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={label} title={label}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} aria-label={label} title={label} disabled={disabled}>
      {children}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Panel className="py-14 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(55,95,68,0.08)] text-[var(--primary)]">
        {icon}
      </span>
      <p className="mt-4 text-[16px] font-medium text-[#141a16]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[13px] text-black/55">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Panel>
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
    </div>
  );
}

export function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="h-10 rounded-[12px] bg-white px-4 text-[13px] text-black/70 shadow-[0_1px_2px_rgba(20,26,22,0.04)] disabled:opacity-40"
      >
        Previous
      </button>
      <span className="rounded-full bg-white px-4 py-2 text-[13px] tabular-nums text-black/60">
        {page} / {pages}
      </span>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="h-10 rounded-[12px] bg-white px-4 text-[13px] text-black/70 shadow-[0_1px_2px_rgba(20,26,22,0.04)] disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

/** Stat card with "barcode" bars: a share of the total in colour, the rest grey. */
export function StatCard({
  title,
  icon,
  value,
  share,
  color,
  left,
  right,
}: {
  title: string;
  icon: React.ReactNode;
  value: number;
  share: { value: number; total: number };
  color: string;
  left: { label: string; value: number };
  right: { label: string; value: number };
}) {
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[15px] text-black/70">{title}</p>
        <IconBubble>{icon}</IconBubble>
      </div>
      <p className="mt-1 text-[34px] font-medium leading-none tracking-tight tabular-nums text-[#141a16]">{value.toLocaleString()}</p>
      <div className="mt-5">
        <BarcodeBars value={share.value} total={share.total} color={color} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-[12px]">
        <span className="flex items-center gap-1.5 text-black/55">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {left.label} <b className="font-semibold tabular-nums text-[#141a16]">{left.value.toLocaleString()}</b>
        </span>
        <span className="flex items-center gap-1.5 text-black/55">
          <span className="h-2 w-2 rounded-full bg-[#dfe3dd]" />
          {right.label} <b className="font-semibold tabular-nums text-[#141a16]">{right.value.toLocaleString()}</b>
        </span>
      </div>
    </Panel>
  );
}
