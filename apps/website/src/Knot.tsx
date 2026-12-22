import { useEffect, useRef } from 'react';
import { MoveHorizontal } from 'lucide-react';
type Vec = [number, number, number];
const { cos, sin, PI, hypot } = Math;
function center(t: number): Vec {
  return [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.08 * sin(3 * t)];
}
function section(t: number) {
  const [x, y, z] = center(t);
  const [a, b, c] = center(t + 0.0001);
  const d = hypot(a - x, b - y, c - z);
  const [u, v, w] = [(a - x) / d, (b - y) / d, (c - z) / d];
  const r = hypot(u, v);
  return Array.from({ length: 40 }, (_, j): Vec => {
    const f = (2 * PI * j) / 40;
    const m = 0.62 * cos(f),
      n = 0.62 * sin(f);
    return [
      x - (m * v) / r - (n * w * u) / r,
      y + (m * u) / r - (n * w * v) / r,
      z + n * r,
    ];
  });
}
const rings = Array.from({ length: 180 }, (_, i) =>
  section((2 * PI * i) / 180),
);
function draw(canvas: HTMLCanvasElement, angle: number, dark: boolean) {
  const ctx = canvas.getContext('2d')!;
  const bg = dark ? '#191916' : '#faf9f6';
  const ink = dark ? '#eeede6' : '#282824';
  const red = dark ? '#ff865b' : '#e34b22';
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, 460, 340);
  const a = angle - 0.24,
    b = 0.32,
    c = -0.24;
  const points = rings.map((row) =>
    row.map(([x, y, z]): Vec => {
      const i = x * cos(a) - z * sin(a),
        j = x * sin(a) + z * cos(a);
      const k = y * cos(b) - j * sin(b);
      return [
        230 + 56 * (i * cos(c) - k * sin(c)),
        167 + 47 * (k * cos(c) + i * sin(c)),
        y * sin(b) + j * cos(b),
      ];
    }),
  );
  const faces = [];
  for (const [i, row] of points.entries()) {
    const next = points[(i + 1) % points.length]!;
    for (const [j, p] of row.entries()) {
      const k = (j + 1) % row.length;
      const q = row[k]!,
        r = next[k]!,
        s = next[j]!;
      faces.push({
        p,
        q,
        r,
        s,
        depth: p[2] + q[2] + r[2] + s[2],
        hot: i >= 21 && i < 49,
        j,
      });
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { p, q, r, s, hot, j } of faces) {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.lineTo(r[0], r[1]);
    ctx.lineTo(s[0], s[1]);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = bg;
    ctx.lineWidth = 0.46;
    ctx.stroke();
    ctx.strokeStyle = hot ? red : ink;
    ctx.lineWidth = hot ? 1.03 : 0.84;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.moveTo(r[0], r[1]);
    ctx.lineTo(s[0], s[1]);
    ctx.stroke();
    if (j % 5 === 0 || j % 5 === 4) {
      ctx.lineWidth = 0.41;
      ctx.beginPath();
      const [a, b] = j % 5 === 0 ? [p, s] : [q, r];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
  }
}
export default function Knot({ dark }: { dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    angle = useRef(0),
    start = useRef(0);
  useEffect(() => {
    draw(canvas.current!, angle.current, dark);
  }, [dark]);
  const rotate = (n: number) => {
    angle.current = n;
    canvas.current!.setAttribute(
      'aria-valuenow',
      String(Math.round(((((n * 180) / PI) % 360) + 360) % 360)),
    );
    draw(canvas.current!, n, dark);
  };
  return (
    <figure className="knot">
      <canvas
        width={1380}
        height={1020}
        role="slider"
        aria-label="Rotate trefoil knot"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={0}
        tabIndex={0}
        ref={canvas}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            rotate(angle.current + (e.key === 'ArrowRight' ? 0.18 : -0.18));
          }
        }}
        onPointerDown={(e) => {
          start.current = angle.current - e.clientX / 100;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            rotate(start.current + e.clientX / 100);
        }}
      />
      <figcaption>
        <MoveHorizontal size={14} /> Drag to rotate
      </figcaption>
    </figure>
  );
}
