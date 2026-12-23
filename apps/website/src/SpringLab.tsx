import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';

/** Integrates x'' = -k(x - 1) - c·x' for a unit mass moving from 0 to 1. */
export function simulate(stiffness: number, damping: number) {
  const dt = 1 / 480;
  const points: [number, number][] = [[0, 0]];
  let x = 0,
    v = 0,
    peak = 0,
    settle = 0;
  for (let t = dt; t <= 4; t += dt) {
    v += (-stiffness * (x - 1) - damping * v) * dt;
    x += v * dt;
    points.push([t, x]);
    peak = Math.max(peak, x);
    if (Math.abs(x - 1) > 0.01) settle = t;
  }
  const duration = Math.max(0.12, settle);
  const at = (t: number) =>
    points[Math.min(points.length - 1, Math.round(t / dt))]![1];
  const stops = Array.from({ length: 17 }, (_, i) =>
    i === 16 ? 1 : +at((duration * i) / 16).toFixed(2),
  );
  return {
    duration,
    overshoot: Math.max(0, peak - 1),
    ratio: damping / (2 * Math.sqrt(stiffness)),
    stops,
    at,
  };
}

const easeOut = (u: number) => 1 - Math.pow(1 - Math.min(1, u), 3);

export default function SpringLab({
  stiffness,
  damping,
}: {
  stiffness: number;
  damping: number;
}) {
  const [replay, setReplay] = useState(0);
  const spring = useMemo(
    () => simulate(stiffness, damping),
    [stiffness, damping],
  );
  const ms = Math.round(spring.duration * 1000);
  const span = Math.max(spring.duration * 1.18, 0.5);
  const top = Math.max(1.3, 1 + spring.overshoot + 0.08);
  const x = (t: number) => (300 * t) / span;
  const y = (v: number) => 112 - (100 * v) / top;
  const path = (f: (t: number) => number) =>
    Array.from({ length: 121 }, (_, i) => {
      const t = (span * i) / 120;
      return (i ? 'L' : 'M') + x(t).toFixed(1) + ' ' + y(f(t)).toFixed(1);
    }).join(' ');
  const css = 'linear(' + spring.stops.join(', ') + ')';
  const run = stiffness + '-' + damping + '-' + replay;
  return (
    <section className="spring" aria-label="Spring motion lab">
      <dl className="springStats">
        <div>
          <dt>Settles in</dt>
          <dd>{ms} ms</dd>
        </div>
        <div>
          <dt>Peak overshoot</dt>
          <dd>{(spring.overshoot * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Damping ratio</dt>
          <dd>ζ {spring.ratio.toFixed(2)}</dd>
        </div>
      </dl>
      <div className="springPlot">
        <div className="springLegend">
          <span>
            <i /> Spring x(t)
          </span>
          <span>
            <i /> Ease-out
          </span>
          <button
            type="button"
            className="springReplay"
            aria-label="Rerun motion"
            onClick={() => setReplay(replay + 1)}
          >
            <RotateCcw size={13} /> Rerun
          </button>
        </div>
        <svg
          viewBox="0 0 300 120"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Spring response settling in ${ms} milliseconds compared with ease-out`}
        >
          <line className="springTarget" x1="0" x2="300" y1={y(1)} y2={y(1)} />
          <line
            className="springSettle"
            x1={x(spring.duration)}
            x2={x(spring.duration)}
            y1="6"
            y2="112"
          />
          <path
            className="springEase"
            d={path((t) => easeOut(t / spring.duration))}
          />
          <path className="springCurve" d={path(spring.at)} />
        </svg>
        <div className="springDots" aria-hidden="true">
          {spring.stops.map((v, i) => (
            <i
              key={i}
              style={{
                left: (100 * x((spring.duration * i) / 16)) / 300 + '%',
                top: (100 * y(v)) / 120 + '%',
              }}
            />
          ))}
        </div>
      </div>
      <div className="springTracks" key={run}>
        {(
          [
            ['Spring', css],
            ['Ease-out', 'cubic-bezier(0.33, 1, 0.68, 1)'],
          ] as const
        ).map(([name, ease]) => (
          <div className="springTrack" key={name}>
            <span>{name}</span>
            <div className="springRail">
              {spring.stops.map((v, i) =>
                name === 'Spring' ? (
                  <i
                    key={i}
                    style={{ left: 'calc(' + v + ' * (100% - 24px))' }}
                  />
                ) : null,
              )}
              <div
                className="springRun"
                style={{
                  animationDuration: ms + 'ms',
                  animationTimingFunction: ease,
                }}
              >
                <b />
              </div>
            </div>
          </div>
        ))}
      </div>
      <code className="springCss" title={css}>
        <span>animation-timing-function:</span> {css}
      </code>
    </section>
  );
}
