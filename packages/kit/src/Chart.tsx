import {
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { z } from 'zod';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import {
  formatNumber,
  formatTick,
  niceTicks,
  useWidth,
  withUnit,
} from './util';

const point = z.object({ x: z.union([z.number(), z.string()]), y: z.number() });
type Point = z.output<typeof point>;
type Kind = 'line' | 'area' | 'bar' | 'scatter';
type Line = { name: string; dashed: boolean; points: Point[] };

const HEIGHT = 240;
const CHAR = 6.4;

function nearest(sorted: number[], value: number) {
  let lo = 0;
  let hi = sorted.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid]! < value) lo = mid;
    else hi = mid;
  }
  return Math.abs(sorted[hi]! - value) < Math.abs(sorted[lo]! - value)
    ? hi
    : lo;
}

function layout(
  type: Kind,
  lines: Line[],
  width: number,
  xLabel: string,
  yLabel: string,
  originAxes: boolean,
) {
  const all = lines.flatMap((s) => s.points);
  const allNumeric = all.every(
    (p) => typeof p.x === 'number' && Number.isFinite(p.x),
  );
  const numeric = type !== 'bar' && allNumeric;
  // Category keys (bar or string x) or the sorted union of numeric x values (curves).
  let keys: (number | string)[];
  if (numeric || allNumeric)
    keys = [...new Set(all.map((p) => p.x as number))].sort((a, b) => a - b);
  else keys = [...new Set(all.map((p) => String(p.x)))];
  const keyText = keys.map((k) =>
    typeof k === 'number' ? formatNumber(k) : k,
  );

  const ys = all.map((p) => p.y).filter(Number.isFinite);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  if (type === 'bar' || type === 'area') {
    yMin = Math.min(0, yMin);
    yMax = Math.max(0, yMax);
  }
  const yt = niceTicks(yMin, yMax, 5);
  const left =
    Math.max(...yt.ticks.map((t) => formatTick(t, yt.step).length)) * CHAR + 14;
  const top = yLabel ? 24 : 10;
  const bottom = HEIGHT - (xLabel ? 42 : 26);
  const right = width - 14;
  const plotW = Math.max(20, right - left);
  const py = (v: number) =>
    bottom - ((v - yt.lo) / (yt.hi - yt.lo)) * (bottom - top);

  const xMin = numeric ? (keys[0] as number) : 0;
  const xMax = numeric ? (keys[keys.length - 1] as number) : 0;
  const xSpan = xMax - xMin || 1;
  const band = plotW / Math.max(1, keys.length);
  const index = new Map(keys.map((k, i) => [String(k), i]));
  const keyX = (i: number) =>
    numeric
      ? left +
        (((keys[i] as number) - (xMax === xMin ? xMin - 0.5 : xMin)) / xSpan) *
          plotW
      : left + band * (i + 0.5);
  const px = (x: number | string) =>
    numeric
      ? left +
        (((x as number) - (xMax === xMin ? xMin - 0.5 : xMin)) / xSpan) * plotW
      : keyX(index.get(String(x)) ?? 0);

  // Tick labels along x.
  const xTicks: { x: number; text: string }[] = [];
  if (numeric) {
    const xt = niceTicks(xMin, xMax, Math.max(2, Math.floor(plotW / 84)));
    for (const t of xt.ticks)
      if (t >= xMin - 1e-9 && t <= xMax + 1e-9)
        xTicks.push({ x: px(t), text: formatTick(t, xt.step) });
  } else {
    const longest = Math.max(...keyText.map((t) => t.length)) * CHAR + 12;
    const stride = Math.max(
      1,
      Math.ceil(keys.length / Math.max(1, Math.floor(plotW / longest))),
    );
    keyText.forEach((text, i) => {
      if (i % stride === 0) xTicks.push({ x: keyX(i), text });
    });
  }

  const base = py(Math.min(Math.max(0, yt.lo), yt.hi));
  const marks = lines.map((s, k) => {
    const pts = (
      numeric
        ? [...s.points].sort((a, b) => (a.x as number) - (b.x as number))
        : s.points
    )
      .filter((p) => Number.isFinite(p.y))
      .map((p) => ({
        x: px(p.x),
        y: py(p.y),
        key: index.get(String(p.x)) ?? 0,
        p,
      }));
    const d = pts
      .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1))
      .join('');
    const area = pts.length
      ? d +
        'L' +
        pts[pts.length - 1]!.x.toFixed(1) +
        ' ' +
        base.toFixed(1) +
        'L' +
        pts[0]!.x.toFixed(1) +
        ' ' +
        base.toFixed(1) +
        'Z'
      : '';
    const sortedX = pts.map((p) => p.x);
    const byKey = new Map(pts.map((p) => [p.key, p]));
    return {
      ...s,
      color: `var(--iui-c${(k % 6) + 1})`,
      pts,
      d,
      area,
      sortedX,
      byKey,
    };
  });
  const inner = band * 0.72;
  const sub = inner / Math.max(1, lines.length);
  return {
    numeric,
    keys,
    keyText,
    keyX,
    yt,
    py,
    left,
    right,
    top,
    bottom,
    band,
    inner,
    sub,
    base,
    xTicks,
    marks,
    zeroX: originAxes && numeric && xMin <= 0 && xMax >= 0 ? px(0) : undefined,
    zeroY:
      (originAxes || type === 'bar') && yt.lo < 0 && yt.hi > 0
        ? py(0)
        : undefined,
  };
}

export const Chart = defineComponent({
  name: 'Chart',
  description:
    'SVG chart for business data and 2D math curves (line, area, bar, scatter). Numeric x is spaced proportionally; string x is categorical. Stream literal data as <points><item x={0} y={12}/></points>, or pass a computed array for functions (e.g. points={pts.value}). Use series for multiple named lines/bars, dashed for references, originAxes for math plots crossing zero.',
  props: {
    title: z.string().default(''),
    type: z.enum(['line', 'area', 'bar', 'scatter']).default('line'),
    xLabel: z.string().default(''),
    yLabel: z.string().default(''),
    unit: z.string().default(''),
    originAxes: z.boolean().default(false),
    points: z.array(point).max(500).default([]),
    series: z
      .array(
        z.object({
          name: z.string(),
          dashed: z.boolean().default(false),
          points: z.array(point).max(500).default([]),
        }),
      )
      .max(6)
      .default([]),
  },
  component: ({
    title,
    type,
    xLabel,
    yLabel,
    unit,
    originAxes,
    points,
    series,
  }) => {
    const id = useId();
    const [ref, width] = useWidth<HTMLDivElement>(560);
    const [active, setActive] = useState<number | null>(null);
    const lines = useMemo(
      () =>
        [
          ...(points.length
            ? [
                {
                  name: series.length
                    ? title || yLabel || 'Value'
                    : yLabel || title || 'Value',
                  dashed: false,
                  points,
                },
              ]
            : []),
          ...series,
        ].filter((s) => s.points.length > 0),
      [points, series, title, yLabel],
    );
    const m = useMemo(
      () =>
        lines.length
          ? layout(type, lines, width, xLabel, yLabel, originAxes)
          : undefined,
      [type, lines, width, xLabel, yLabel, originAxes],
    );

    if (!m)
      return (
        <figure className="iui-kit iui-card iui-chart" aria-busy="true">
          {title && (
            <div className="iui-head">
              <span className="iui-title">{title}</span>
            </div>
          )}
          <div className="iui-wait" style={{ height: HEIGHT }}>
            Waiting for data…
          </div>
        </figure>
      );

    const last = m.keys.length - 1;
    const at = active === null ? last : Math.min(active, last);
    const cursor = m.keyX(at);
    const readout = m.marks.map((s) => {
      if (m.numeric) {
        if (!s.pts.length) return undefined;
        return s.pts[nearest(s.sortedX, cursor)];
      }
      return s.byKey.get(at);
    });
    const primary = readout.find(Boolean);
    const xText = primary
      ? typeof primary.p.x === 'number'
        ? formatNumber(primary.p.x)
        : primary.p.x
      : m.keyText[at];

    const pick = (clientX: number, rect: DOMRect) => {
      const x = ((clientX - rect.left) / (rect.width || 1)) * width;
      if (!Number.isFinite(x)) return;
      if (m.numeric)
        setActive(
          nearest(
            m.keys.map((_, i) => m.keyX(i)),
            x,
          ),
        );
      else
        setActive(
          Math.max(0, Math.min(last, Math.floor((x - m.left) / m.band))),
        );
    };
    const onPointer = (e: PointerEvent<SVGSVGElement>) =>
      pick(e.clientX, e.currentTarget.getBoundingClientRect());
    const onKeyDown = (e: KeyboardEvent) => {
      let next: number | null | undefined;
      if (e.key === 'ArrowRight') next = Math.min(last, (active ?? last) + 1);
      else if (e.key === 'ArrowLeft') next = Math.max(0, (active ?? last) - 1);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      else if (e.key === 'Escape') next = null;
      if (next === undefined) return;
      e.preventDefault();
      setActive(next);
    };
    const bar = type === 'bar';

    return (
      <figure className="iui-kit iui-card iui-chart">
        <div className="iui-head">
          {title && (
            <span className="iui-title" id={id}>
              {title}
            </span>
          )}
          <output className="iui-readout" aria-live="polite">
            {primary && (
              <strong>{withUnit(formatNumber(primary.p.y), unit)}</strong>
            )}
            <span>
              {xLabel ? xLabel + ' ' : ''}
              {xText}
            </span>
          </output>
        </div>
        <div
          ref={ref}
          className="iui-plot"
          tabIndex={0}
          role="group"
          aria-labelledby={title ? id : undefined}
          aria-label={title ? undefined : 'Chart'}
          aria-roledescription="chart"
          onKeyDown={onKeyDown}
        >
          <svg
            width="100%"
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            role="img"
            aria-label={`${title || 'Chart'}: ${m.marks.map((s) => s.name + ' (' + s.pts.length + ' points)').join(', ')}`}
            onPointerMove={onPointer}
            onPointerDown={onPointer}
            onPointerLeave={() => setActive(null)}
          >
            {yLabel && (
              <text className="iui-axis-label" x={m.left} y={12}>
                {yLabel}
              </text>
            )}
            {xLabel && (
              <text
                className="iui-axis-label"
                x={m.right}
                y={HEIGHT - 6}
                textAnchor="end"
              >
                {xLabel}
              </text>
            )}
            <g className="iui-grid">
              {m.yt.ticks.map((t) => (
                <line
                  key={t}
                  x1={m.left}
                  x2={m.right}
                  y1={m.py(t)}
                  y2={m.py(t)}
                />
              ))}
            </g>
            <g className="iui-ticks">
              {m.yt.ticks.map((t) => (
                <text key={t} x={m.left - 8} y={m.py(t) + 4} textAnchor="end">
                  {formatTick(t, m.yt.step)}
                </text>
              ))}
              {m.xTicks.map((t, i) => (
                <text key={i} x={t.x} y={m.bottom + 17} textAnchor="middle">
                  {t.text}
                </text>
              ))}
            </g>
            {bar && active !== null && (
              <rect
                className="iui-band"
                x={cursor - m.band / 2}
                y={m.top}
                width={m.band}
                height={m.bottom - m.top}
                rx={6}
              />
            )}
            {m.zeroY !== undefined && (
              <line
                className="iui-axis"
                x1={m.left}
                x2={m.right}
                y1={m.zeroY}
                y2={m.zeroY}
              />
            )}
            {m.zeroX !== undefined && (
              <line
                className="iui-axis"
                x1={m.zeroX}
                x2={m.zeroX}
                y1={m.top}
                y2={m.bottom}
              />
            )}
            {m.marks.map((s, k) =>
              bar ? (
                <g key={k} className="iui-series" style={{ fill: s.color }}>
                  {s.pts.map((p, i) => {
                    const x = m.keyX(p.key) - m.inner / 2 + k * m.sub;
                    return (
                      <rect
                        key={i}
                        x={x + Math.min(1, m.sub / 6)}
                        width={Math.max(1, m.sub - Math.min(2, m.sub / 3))}
                        y={Math.min(p.y, m.base)}
                        height={Math.max(1, Math.abs(m.base - p.y))}
                        rx={Math.min(4, m.sub / 4)}
                        opacity={
                          s.dashed
                            ? 0.45
                            : active === null || active === p.key
                              ? 1
                              : 0.55
                        }
                      />
                    );
                  })}
                </g>
              ) : (
                <g
                  key={k}
                  className="iui-series"
                  style={{ stroke: s.color, fill: s.color }}
                >
                  {type === 'area' && (
                    <path d={s.area} stroke="none" opacity={0.14} />
                  )}
                  {type !== 'scatter' && (
                    <path
                      d={s.d}
                      fill="none"
                      strokeWidth={s.dashed ? 1.5 : 2.25}
                      strokeDasharray={s.dashed ? '5 5' : undefined}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}
                  {(type === 'scatter' || (s.pts.length <= 24 && !s.dashed)) &&
                    s.pts.map((p, i) => (
                      <circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={type === 'scatter' ? 3.5 : 2.5}
                        style={{ stroke: 'var(--iui-card)' }}
                        strokeWidth={type === 'scatter' ? 1 : 1.5}
                        opacity={type === 'scatter' ? 0.85 : 1}
                      />
                    ))}
                </g>
              ),
            )}
            {!bar && active !== null && (
              <g className="iui-cursor">
                <line x1={cursor} x2={cursor} y1={m.top} y2={m.bottom} />
                {readout.map(
                  (p, k) =>
                    p && (
                      <circle
                        key={k}
                        cx={p.x}
                        cy={p.y}
                        r={4.5}
                        style={{
                          fill: m.marks[k]!.color,
                          stroke: 'var(--iui-card)',
                        }}
                        strokeWidth={2}
                      />
                    ),
                )}
              </g>
            )}
          </svg>
        </div>
        {m.marks.length > 1 && (
          <ul className="iui-legend">
            {m.marks.map((s, k) => (
              <li key={k}>
                <i
                  style={{ background: s.color }}
                  data-dashed={s.dashed || undefined}
                />
                <span>{s.name}</span>
                {readout[k] && (
                  <b>{withUnit(formatNumber(readout[k].p.y), unit)}</b>
                )}
              </li>
            ))}
          </ul>
        )}
      </figure>
    );
  },
});
