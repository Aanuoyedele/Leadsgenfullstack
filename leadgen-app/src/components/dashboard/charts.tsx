'use client';

import { useId } from 'react';

/* Hand-rolled charts for the overview. Lines are drawn in an SVG that stretches to its box
   (preserveAspectRatio="none", strokes kept crisp with non-scaling-stroke); dots and labels
   are HTML positioned in percentages on top, so they never get distorted. */

type Pt = { x: number; y: number };

/** Monotone cubic (Fritsch–Carlson) through the points: smooth, but never overshoots
    above a peak or below the baseline, so a flat zero stays flat. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function smoothPath(pts: Pt[], _tension = 0) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0].x},${pts[0].y}`;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    m.push((pts[i + 1].y - pts[i].y) / (dx[i] || 1));
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) t.push(0);
    else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      t.push((w1 + w2) / (w1 / m[i - 1] + w2 / m[i]));
    }
  }
  t.push(m[n - 2]);
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i].x + h},${pts[i].y + t[i] * h} ${pts[i + 1].x - h},${pts[i + 1].y - t[i + 1] * h} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

/** Map values to 0–100 coordinates, leaving headroom so peaks don't touch the edge. */
function toPoints(values: number[], max: number, top = 18, bottom = 92): Pt[] {
  const n = Math.max(values.length - 1, 1);
  const safeMax = max > 0 ? max : 1;
  return values.map((v, i) => ({ x: (i / n) * 100, y: bottom - (v / safeMax) * (bottom - top) }));
}

/* ── Barcode bars (stat cards) ─────────────────────────────────────────── */

export function BarcodeBars({
  value,
  total,
  color,
  bars = 34,
}: {
  value: number;
  total: number;
  color: string;
  bars?: number;
}) {
  const filled = total > 0 ? Math.round((value / total) * bars) : 0;
  return (
    <div className="flex h-9 items-end gap-[3px]" role="img" aria-label={`${value} of ${total}`}>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className="flex-1 rounded-full"
          style={{
            height: '100%',
            background: i < filled ? `linear-gradient(180deg, ${color}66 0%, ${color} 100%)` : '#e6e9e4',
          }}
        />
      ))}
    </div>
  );
}

/* ── Smooth area trend (Lead trends) ───────────────────────────────────── */

export function AreaTrendChart({
  values,
  labels,
  color = '#375F44',
}: {
  values: number[];
  labels: string[];
  color?: string;
}) {
  const gid = useId().replace(/:/g, '');
  const max = Math.max(...values, 1);
  const pts = toPoints(values, max);
  const line = smoothPath(pts);
  const area = `${line} L100,100 L0,100 Z`;
  // Highlight the busiest day; fall back to the latest point when everything is zero.
  const peak = values.some((v) => v > 0) ? values.indexOf(max) : values.length - 1;
  const hp = pts[peak] ?? { x: 100, y: 92 };

  return (
    <div className="relative h-full min-h-[150px] w-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`a${gid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#a${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.25" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        <line x1={hp.x} x2={hp.x} y1={hp.y} y2="100" stroke={color} strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.6" />
      </svg>
      <span
        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white shadow"
        style={{ left: `${hp.x}%`, top: `${hp.y}%`, background: color }}
      />
      <span
        className="absolute -translate-x-1/2 rounded-[8px] px-2 py-0.5 text-[11px] font-semibold text-white shadow-md whitespace-nowrap"
        style={{ left: `clamp(24px, ${hp.x}%, calc(100% - 24px))`, top: `calc(${hp.y}% - 30px)`, background: color }}
        title={labels[peak]}
      >
        {values[peak]?.toLocaleString() ?? 0}
      </span>
    </div>
  );
}

/* ── Two crossing lines (Contact coverage) ─────────────────────────────── */

export function DualLineChart({
  a,
  b,
  colorA = '#375F44',
  colorB = '#E4562E',
  focus,
}: {
  a: number[];
  b: number[];
  colorA?: string;
  colorB?: string;
  /** Index to pin the tooltip to; defaults to the latest point. */
  focus?: number;
}) {
  const max = 100;
  const pa = toPoints(a, max, 14, 90);
  const pb = toPoints(b, max, 14, 90);
  const i = focus ?? Math.max(a.length - 1, 0);
  const fp = pa[i] ?? { x: 50, y: 50 };

  return (
    <div className="relative h-full min-h-[130px] w-full">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        {[25, 50, 75].map((y) => (
          <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#eef0ec" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={smoothPath(pb, 0.22)} fill="none" stroke={colorB} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" opacity="0.85" />
        <path d={smoothPath(pa, 0.22)} fill="none" stroke={colorA} strokeWidth="2.25" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        <line x1={fp.x} x2={fp.x} y1={fp.y} y2="100" stroke="#141a16" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.25" />
      </svg>
      <span
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#141a16] shadow"
        style={{ left: `${fp.x}%`, top: `${fp.y}%` }}
      />
      <span
        className="absolute -translate-x-1/2 rounded-[8px] bg-[#141a16] px-2 py-0.5 text-[11px] font-semibold text-white shadow-md"
        style={{ left: `clamp(22px, ${fp.x}%, calc(100% - 22px))`, top: `calc(${fp.y}% - 28px)` }}
      >
        {a[i] ?? 0}%
      </span>
    </div>
  );
}

/* ── Hatched columns (Leads by niche) ──────────────────────────────────── */

export function HatchedColumns({
  items,
  highlight,
}: {
  items: { label: string; count: number }[];
  /** Index drawn in the accent colour. */
  highlight: number;
}) {
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <div className="flex h-full items-end gap-2 sm:gap-3">
      {items.map((item, i) => {
        const hot = i === highlight;
        const h = Math.max((item.count / max) * 100, 6);
        return (
          <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="mb-2 min-w-0">
              <p className="truncate text-[11px] text-black/50 capitalize">{item.label}</p>
              <p className="text-lg sm:text-[22px] font-medium leading-tight tabular-nums">{item.count.toLocaleString()}</p>
            </div>
            <div
              className="relative w-full overflow-hidden rounded-t-[10px]"
              style={{
                height: `${h}%`,
                background: hot
                  ? 'linear-gradient(180deg, #F2A488 0%, #E4562E 100%)'
                  : 'linear-gradient(180deg, #9CC3A4 0%, #375F44 100%)',
              }}
            >
              {/* Fine diagonal hatching, as in the reference */}
              <span
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(135deg, rgba(255,255,255,0.9) 0 1px, transparent 1px 5px)',
                }}
              />
              <span className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/35 to-transparent" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Sparkline (sidebar promo) ─────────────────────────────────────────── */

export function Sparkline({ values, color = '#375F44' }: { values: number[]; color?: string }) {
  const pts = toPoints(values, Math.max(...values, 1), 10, 90);
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
      <path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}
