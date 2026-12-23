import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import { z } from 'zod';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import {
  clamp,
  formatNumber,
  isDark,
  useSchemeVersion,
  useWidth,
} from './util';

const { cos, sin, PI, round } = Math;
type RGB = [number, number, number];
// Perceptual ramp (indigo → teal → sand → ember), legible on light and dark cards.
const RAMP: RGB[] = [
  [52, 62, 148],
  [46, 123, 181],
  [42, 170, 160],
  [233, 196, 106],
  [231, 111, 60],
];
const GRADIENT = `linear-gradient(90deg, ${RAMP.map((c) => `rgb(${c.join(' ')})`).join(', ')})`;
function ramp(t: number): RGB {
  const x = clamp(t, 0, 1) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const f = x - i;
  const a = RAMP[i]!;
  const b = RAMP[i + 1]!;
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

type Surface = {
  rows: number;
  cols: number;
  z: number[][];
  min: number;
  max: number;
};
/** Uses the first row's width, ignoring shorter (still streaming) rows and non-finite cells. */
function normalize(grid: number[][]): Surface | undefined {
  const cols = grid[0]?.length ?? 0;
  if (cols < 2) return;
  const z = grid
    .filter((row) => row.length >= cols)
    .map((row) => row.slice(0, cols));
  if (z.length < 2) return;
  let min = Infinity;
  let max = -Infinity;
  for (const row of z)
    for (const v of row)
      if (Number.isFinite(v)) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
  if (!Number.isFinite(min)) return;
  return { rows: z.length, cols, z, min, max };
}

type View = { yaw: number; pitch: number };
function draw(
  canvas: HTMLCanvasElement,
  s: Surface,
  view: View,
  width: number,
  height: number,
) {
  const dpr =
    typeof devicePixelRatio === 'number'
      ? Math.min(3, devicePixelRatio || 1)
      : 1;
  const w = round(width * dpr);
  const h = round(height * dpr);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const dark = isDark(canvas);
  const ink = getComputedStyle(canvas).color || (dark ? '#eeede6' : '#282824');
  const span = s.max - s.min;
  const { yaw, pitch } = view;
  const cy = cos(yaw);
  const sy = sin(yaw);
  const cp = cos(pitch);
  const sp = sin(pitch);
  const lift = 0.62;
  // Fit the worst-case footprint for this pitch (any yaw) inside the canvas.
  const pad = 10;
  const scale = Math.max(
    10,
    Math.min(
      (width / 2 - pad) / Math.SQRT2,
      (height / 2 - pad) /
        (Math.SQRT2 * Math.abs(sin(pitch)) + lift * Math.abs(cos(pitch))),
    ),
  );
  const ox = width / 2;
  const oy = height / 2;
  // Project every vertex once: x/y in [-1, 1], height in [-lift, lift].
  const pts = s.z.map((row, r) =>
    row.map((v, c) => {
      const x = (c / (s.cols - 1)) * 2 - 1;
      const y = (r / (s.rows - 1)) * 2 - 1;
      const t = span > 0 && Number.isFinite(v) ? (v - s.min) / span : 0.5;
      const hz = (t * 2 - 1) * lift;
      const rx = x * cy - y * sy;
      const ry = x * sy + y * cy;
      return {
        sx: ox + rx * scale,
        sy: oy + (ry * sp - hz * cp) * scale,
        d: ry * cp + hz * sp,
        t,
        x,
        y,
        hz,
      };
    }),
  );
  const faces: { q: (typeof pts)[0]; d: number; t: number; shade: number }[] =
    [];
  for (let r = 0; r < s.rows - 1; r++)
    for (let c = 0; c < s.cols - 1; c++) {
      const a = pts[r]![c]!;
      const b = pts[r]![c + 1]!;
      const e = pts[r + 1]![c + 1]!;
      const f = pts[r + 1]![c]!;
      // Lambert shading from the world-space normal against a fixed key light.
      const ux = b.x - a.x,
        uz = b.hz - a.hz;
      const vy = f.y - a.y,
        vz = f.hz - a.hz;
      const nx = -uz * vy,
        ny = -ux * vz,
        nz = ux * vy;
      const len = Math.hypot(nx, ny, nz) || 1;
      const light = Math.abs((nx * -0.4 + ny * -0.5 + nz * 0.77) / len);
      faces.push({
        q: [a, b, e, f],
        d: a.d + b.d + e.d + f.d,
        t: (a.t + b.t + e.t + f.t) / 4,
        shade: 0.62 + 0.38 * light,
      });
    }
  faces.sort((m, n) => m.d - n.d);
  const dense = (s.rows - 1) * (s.cols - 1) > 600;
  ctx.lineJoin = 'round';
  ctx.lineWidth = dense ? 0.35 : 0.6;
  for (const { q, t, shade } of faces) {
    const [r, g, b] = ramp(t);
    const k = dark ? shade * 0.92 : shade;
    ctx.beginPath();
    ctx.moveTo(q[0]!.sx, q[0]!.sy);
    for (let i = 1; i < 4; i++) ctx.lineTo(q[i]!.sx, q[i]!.sy);
    ctx.closePath();
    ctx.fillStyle = `rgb(${round(r * k)} ${round(g * k)} ${round(b * k)})`;
    ctx.fill();
    ctx.globalAlpha = dark ? 0.22 : 0.16;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

export const Surface3D = defineComponent({
  name: 'Surface3D',
  description:
    'Rotatable 3D surface plot of z = f(x, y) (loss landscapes, saddles, Gaussians, interference). grid[row][col] holds z heights sampled on an evenly spaced x/y lattice (2–40 rows); compute it in <script>, e.g. grid={g.value}. Users drag or use arrow keys to orbit.',
  props: {
    title: z.string().default(''),
    xLabel: z.string().default('x'),
    yLabel: z.string().default('y'),
    zLabel: z.string().default('z'),
    grid: z.array(z.array(z.number())).min(2).max(40),
  },
  component: ({ title, xLabel, yLabel, zLabel, grid }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const [box, width] = useWidth<HTMLDivElement>(480);
    const height = Math.round(clamp(width * 0.66, 200, 340));
    const view = useRef<View>({ yaw: -0.65, pitch: 0.72 });
    const drag = useRef<{
      x: number;
      y: number;
      yaw: number;
      pitch: number;
    } | null>(null);
    const frame = useRef(0);
    const scheme = useSchemeVersion();
    const surface = useMemo(() => normalize(grid), [grid]);
    const paint = () => {
      if (canvas.current && surface)
        draw(canvas.current, surface, view.current, width, height);
    };
    const schedule = () => {
      if (typeof requestAnimationFrame !== 'function') return paint();
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(paint);
    };
    const announce = () => {
      const el = canvas.current;
      if (!el) return;
      const deg = round(((((view.current.yaw * 180) / PI) % 360) + 360) % 360);
      el.setAttribute('aria-valuenow', String(deg));
      el.setAttribute(
        'aria-valuetext',
        `Yaw ${deg}°, pitch ${round((view.current.pitch * 180) / PI)}°`,
      );
    };
    const rotate = (yaw: number, pitch: number) => {
      view.current = { yaw, pitch: clamp(pitch, 0.08, PI / 2 - 0.02) };
      announce();
      schedule();
    };
    useEffect(() => {
      paint();
      announce();
    });
    useEffect(
      () => () => {
        if (typeof cancelAnimationFrame === 'function')
          cancelAnimationFrame(frame.current);
      },
      [],
    );
    void scheme;
    const onKeyDown = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 0.3 : 0.1;
      const { yaw, pitch } = view.current;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, step],
        ArrowDown: [0, -step],
      };
      const move = moves[e.key];
      if (!move) return;
      e.preventDefault();
      rotate(yaw + move[0], pitch + move[1]);
    };
    return (
      <figure className="iui-kit iui-card iui-surface">
        <div className="iui-head">
          <span className="iui-title">
            {title || `${zLabel} = f(${xLabel}, ${yLabel})`}
          </span>
          {surface && (
            <span
              className="iui-ramp"
              aria-label={`${zLabel} from ${formatNumber(surface.min)} to ${formatNumber(surface.max)}`}
            >
              <span>{formatNumber(surface.min)}</span>
              <i style={{ background: GRADIENT }} />
              <span>{formatNumber(surface.max)}</span>
            </span>
          )}
        </div>
        <div ref={box} className="iui-canvas" style={{ height }}>
          {surface ? (
            <canvas
              ref={canvas}
              style={{ width: '100%', height }}
              role="slider"
              tabIndex={0}
              aria-label={`Rotate surface ${title || zLabel}`}
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={0}
              onKeyDown={onKeyDown}
              onPointerDown={(e) => {
                if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY))
                  return;
                drag.current = { x: e.clientX, y: e.clientY, ...view.current };
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (d)
                  rotate(
                    d.yaw + (e.clientX - d.x) / 120,
                    d.pitch + (e.clientY - d.y) / 160,
                  );
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            />
          ) : (
            <div className="iui-wait" style={{ height }}>
              Waiting for surface…
            </div>
          )}
        </div>
        <div className="iui-axes iui-muted">
          <span>
            {xLabel} · {yLabel} → {zLabel}
          </span>
          <span>Drag or use arrow keys to orbit</span>
        </div>
      </figure>
    );
  },
});
