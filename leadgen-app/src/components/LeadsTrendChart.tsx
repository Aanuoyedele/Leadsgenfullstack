'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface TrendPoint {
  /** ISO timestamp of the search */
  date: string;
  /** Leads found by that search */
  leads: number;
  /** What was searched, for the tooltip */
  label: string;
}

const SERIES_COLOR = '#376044';
const SURFACE = '#ffffff';
const GRID = '#e3e6e2';
const AXIS_TEXT = '#5c665f';

const PAD = { top: 16, right: 20, bottom: 34, left: 52 };
const HEIGHT = 260;

function niceCeiling(max: number) {
  if (max <= 5) return 5;
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const scaled = max / pow;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return step * pow;
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export default function LeadsTrendChart({ points }: { points: TrendPoint[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(320, entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Cumulative total over time — the running size of the lead database.
  const series = useMemo(() => {
    const sorted = [...points].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    let running = 0;
    return sorted.map((p) => {
      running += p.leads;
      return { ...p, cumulative: running };
    });
  }, [points]);

  const geometry = useMemo(() => {
    if (series.length < 2) return null;

    const innerW = width - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const yMax = niceCeiling(series[series.length - 1].cumulative);

    const x = (i: number) => PAD.left + (i / (series.length - 1)) * innerW;
    const y = (v: number) => PAD.top + innerH - (v / yMax) * innerH;

    const coords = series.map((d, i) => ({ ...d, cx: x(i), cy: y(d.cumulative) }));
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.cx} ${c.cy}`).join(' ');
    const area =
      `${line} L${coords[coords.length - 1].cx} ${PAD.top + innerH} ` +
      `L${coords[0].cx} ${PAD.top + innerH} Z`;

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      value: Math.round(yMax * t),
      y: y(yMax * t),
    }));

    return { coords, line, area, ticks, innerW, innerH, yMax };
  }, [series, width]);

  const handlePointer = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      if (!geometry) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const px = event.clientX - rect.left;
      let nearest = 0;
      let best = Infinity;
      geometry.coords.forEach((c, i) => {
        const dist = Math.abs(c.cx - px);
        if (dist < best) {
          best = dist;
          nearest = i;
        }
      });
      setActiveIndex(nearest);
    },
    [geometry],
  );

  const total = series.length ? series[series.length - 1].cumulative : 0;

  if (series.length < 2) {
    return (
      <div className="border border-[var(--border)] p-8 text-center">
        <p className="text-sm text-[var(--muted-foreground)]">
          {series.length === 0
            ? 'No searches yet — the trend appears after your first search.'
            : 'One search so far. The trend line appears once you have run a second.'}
        </p>
      </div>
    );
  }

  const active = activeIndex !== null && geometry ? geometry.coords[activeIndex] : null;

  return (
    <div className="border border-[var(--border)]">
      <div className="flex items-start justify-between gap-4 p-5 pb-0">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            Leads collected over time
          </h3>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Running total across {series.length} searches
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="text-xs font-medium text-[var(--secondary-hover)] hover:underline shrink-0"
          aria-pressed={showTable}
        >
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {showTable ? (
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <caption className="sr-only">Leads collected over time</caption>
            <thead>
              <tr className="text-left">
                <th scope="col" className="eyebrow text-[var(--muted-foreground)] pb-2 pr-4">
                  Date
                </th>
                <th scope="col" className="eyebrow text-[var(--muted-foreground)] pb-2 pr-4">
                  Search
                </th>
                <th scope="col" className="eyebrow text-[var(--muted-foreground)] pb-2 pr-4 text-right">
                  Leads
                </th>
                <th scope="col" className="eyebrow text-[var(--muted-foreground)] pb-2 text-right">
                  Running total
                </th>
              </tr>
            </thead>
            <tbody>
              {series.map((d, i) => (
                <tr key={`${d.date}-${i}`} className="border-t border-[var(--border)]">
                  <td className="py-2 pr-4 tabular-nums whitespace-nowrap">{formatDay(d.date)}</td>
                  <td className="py-2 pr-4">{d.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{d.leads.toLocaleString()}</td>
                  <td className="py-2 text-right tabular-nums font-medium">
                    {d.cumulative.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrapRef} className="relative px-5 pb-4">
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`Leads collected over time. ${total.toLocaleString()} leads across ${series.length} searches.`}
            onPointerMove={handlePointer}
            onPointerLeave={() => setActiveIndex(null)}
            className="touch-none"
          >
            {/* Gridlines — hairline, solid, recessive */}
            {geometry!.ticks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={tick.y}
                  y2={tick.y}
                  stroke={GRID}
                  strokeWidth={1}
                />
                <text
                  x={PAD.left - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fontSize={11}
                  fill={AXIS_TEXT}
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {tick.value.toLocaleString()}
                </text>
              </g>
            ))}

            {/* Area wash at ~10% */}
            <path d={geometry!.area} fill={SERIES_COLOR} fillOpacity={0.1} />

            {/* Series line */}
            <path
              d={geometry!.line}
              fill="none"
              stroke={SERIES_COLOR}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* X labels — first, middle, last only, to avoid collisions */}
            {[0, Math.floor((series.length - 1) / 2), series.length - 1].map((i, n, arr) =>
              arr.indexOf(i) === n ? (
                <text
                  key={i}
                  x={geometry!.coords[i].cx}
                  y={HEIGHT - 12}
                  textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}
                  fontSize={11}
                  fill={AXIS_TEXT}
                >
                  {formatDay(series[i].date)}
                </text>
              ) : null,
            )}

            {/* Crosshair */}
            {active && (
              <line
                x1={active.cx}
                x2={active.cx}
                y1={PAD.top}
                y2={PAD.top + geometry!.innerH}
                stroke={SERIES_COLOR}
                strokeOpacity={0.35}
                strokeWidth={1}
              />
            )}

            {/* End marker with 2px surface ring */}
            <circle
              cx={geometry!.coords[series.length - 1].cx}
              cy={geometry!.coords[series.length - 1].cy}
              r={4.5}
              fill={SERIES_COLOR}
              stroke={SURFACE}
              strokeWidth={2}
            />

            {active && activeIndex !== series.length - 1 && (
              <circle
                cx={active.cx}
                cy={active.cy}
                r={4.5}
                fill={SERIES_COLOR}
                stroke={SURFACE}
                strokeWidth={2}
              />
            )}
          </svg>

          {/* Tooltip — value leads, label follows */}
          {active && (
            <div
              className="pointer-events-none absolute z-10 bg-[var(--card)] border border-[var(--border-strong)] px-3 py-2 shadow-sm"
              style={{
                left: Math.min(Math.max(active.cx - 60, 8), width - 150),
                top: Math.max(active.cy - 62, 4),
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  style={{ background: SERIES_COLOR }}
                  className="inline-block w-3 h-0.5"
                />
                <span className="text-sm font-semibold text-[var(--foreground)] tabular-nums">
                  {active.cumulative.toLocaleString()} leads
                </span>
              </div>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                +{active.leads.toLocaleString()} · {formatDay(active.date)}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] truncate max-w-[160px]">
                {active.label}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
