import { useId, useState } from 'react';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';

const number = z.number().min(-1e100).max(1e100);
const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});
const format = (n: number) =>
  n !== 0 && (Math.abs(n) < 0.001 || Math.abs(n) >= 1e12)
    ? n.toExponential(2)
    : compact.format(n);
const exact = (n: number) =>
  n !== 0 && Math.abs(n) < 0.01
    ? n.toPrecision(3)
    : n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export const LineChart = defineComponent({
  name: 'LineChart',
  description:
    'A numeric line chart. Supply points in increasing x order. Use an array expression for calculated curves, or <points><item x={0} y={1} /></points> for streaming observations.',
  props: {
    points: z
      .array(z.object({ x: number, y: number }))
      .max(500)
      .default([]),
    label: z.string().max(80).default(''),
    xLabel: z.string().max(40).default(''),
    unit: z.string().max(16).default(''),
  },
  component: function Plot({ points, label, xLabel, unit }) {
    const id = useId().replaceAll(':', '');
    const [cursor, focus] = useState<number | null>(null);
    if (!points.length)
      return (
        <div className="iui-wait" role="status">
          …
        </div>
      );
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    const left = Math.min(...xs),
      right = Math.max(...xs);
    const low = Math.min(...ys),
      high = Math.max(...ys);
    const pad = low === high ? Math.abs(high) * 0.1 || 1 : (high - low) * 0.08;
    const bottom = low - pad,
      top = high + pad;
    const x = (n: number) =>
      left === right ? 50 : ((n - left) / (right - left)) * 100;
    const y = (n: number) => ((top - n) / (top - bottom)) * 100;
    const first = points[0]!,
      last = points.at(-1)!;
    const current =
      points[Math.min(cursor ?? points.length - 1, points.length - 1)]!;
    const path = points
      .map((p, i) => (i ? 'L' : 'M') + x(p.x) + ' ' + y(p.y))
      .join(' ');
    const desc = [label, exact(current.y) + unit, xLabel, exact(current.x)]
      .filter(Boolean)
      .join(' · ');
    return (
      <section className="iui-line" aria-label={label || 'Line chart'}>
        <div className="iui-readout">
          <div>
            <small>{label}</small>
            <strong>
              {exact(current.y)}
              {unit}
            </strong>
          </div>
          <span>
            {xLabel} {exact(current.x)}
          </span>
        </div>
        <div
          className="iui-plot"
          tabIndex={0}
          role="img"
          aria-label={desc}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const t = ((e.clientX - rect.left) * 100) / rect.width;
            let best = 0;
            for (let i = 1; i < xs.length; i++)
              if (Math.abs(x(xs[i]!) - t) < Math.abs(x(xs[best]!) - t))
                best = i;
            focus(best);
          }}
          onPointerLeave={() => focus(null)}
          onBlur={() => focus(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            focus(
              Math.max(
                0,
                Math.min(
                  points.length - 1,
                  (cursor ?? points.length - 1) +
                    (e.key === 'ArrowLeft' ? -1 : 1),
                ),
              ),
            );
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const value =
              high === low
                ? bottom + ((top - bottom) * i) / 4
                : low + ((high - low) * i) / 4;
            return (
              <div key={i} className="iui-grid" style={{ top: y(value) + '%' }}>
                <span>{format(value)}</span>
              </div>
            );
          })}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".2" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <path
              d={path + ' L' + x(last.x) + ' 100 L' + x(first.x) + ' 100 Z'}
              fill={'url(#' + id + ')'}
            />
            <path
              d={path}
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
              fill="none"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          </svg>
          <i style={{ left: x(current.x) + '%', top: y(current.y) + '%' }} />
          {(left === right ? [left] : [left, (left + right) / 2, right]).map(
            (n, i) => (
              <span key={i} className="iui-tick" style={{ left: x(n) + '%' }}>
                {format(n)}
              </span>
            ),
          )}
        </div>
      </section>
    );
  },
});
