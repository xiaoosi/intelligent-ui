import type { CSSProperties } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';

const surfaces = [
  {
    name: 'Paper',
    bg: '#fffdf8',
    ink: '#1f1d1a',
    muted: '#6f6a62',
    line: '#e7e1d6',
  },
  {
    name: 'Sand',
    bg: '#f3e8d6',
    ink: '#2a2118',
    muted: '#74624d',
    line: '#dccbb1',
  },
  {
    name: 'Ink',
    bg: '#1d1b18',
    ink: '#f4efe6',
    muted: '#a8a196',
    line: '#3a3631',
  },
];

/** HSL → hex. Mirrors the channel math the example script runs in QuickJS. */
function hex(hue: number, saturation: number, lightness: number) {
  const a = saturation * Math.min(lightness, 1 - lightness);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const v = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return '#' + channel(0) + channel(8) + channel(4);
}

export default function ThemePreview({
  hue,
  chroma,
  radius,
  surface,
  contrast,
}: {
  hue: number;
  chroma: number;
  radius: number;
  surface: number;
  contrast: number;
}) {
  const s = surfaces[surface] ?? surfaces[0]!;
  const dark = surface === 2;
  const accent = hex(hue, chroma / 100, dark ? 0.68 : 0.38);
  const on = dark ? s.bg : '#ffffff';
  const style = {
    '--t-accent': accent,
    '--t-on': on,
    '--t-bg': s.bg,
    '--t-ink': s.ink,
    '--t-muted': s.muted,
    '--t-line': s.line,
    '--t-radius': radius + 'px',
  } as CSSProperties;
  const grades = [
    ['AA', 4.5],
    ['AAA', 7],
  ] as const;
  return (
    <section className="theme" style={style} aria-label="Theme preview">
      <div className="themeCanvas">
        <div className="themeTop">
          <span className="themeBrand">
            <i /> Ember UI
          </span>
          <span className="themePill">
            <i /> Live
          </span>
        </div>
        <div className="themeField">
          <label>Work email</label>
          <div className="themeInput">
            ada@studio.dev
            <span />
          </div>
        </div>
        <div className="themeActions">
          <span className="themeButton" role="presentation">
            <Lock size={13} /> Pay $48
          </span>
          <span className="themeGhost">Later</span>
        </div>
        <div className="themeCard">
          <Sparkles size={15} />
          <div>
            <b>Free returns</b>
            <small>Accent card · 30-day window</small>
          </div>
        </div>
      </div>
      <div className="themeAudit">
        <div className="themeRatio">
          <small>Button label contrast</small>
          <output aria-label="Contrast ratio">{contrast.toFixed(1)}:1</output>
        </div>
        <ul className="themeGrades">
          {grades.map(([name, min]) => {
            const pass = contrast >= min;
            return (
              <li key={name} className={pass ? 'pass' : 'fail'}>
                {pass ? <Check size={12} /> : <X size={12} />}
                {name}
              </li>
            );
          })}
        </ul>
        <div className="themeSwatches">
          <span>
            <i style={{ background: accent }} />
            {accent}
          </span>
          <span>
            <i style={{ background: s.bg }} />
            {s.name}
          </span>
        </div>
      </div>
    </section>
  );
}
