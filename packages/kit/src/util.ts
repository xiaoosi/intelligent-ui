import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const useIsoLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Local optimistic copy of a controlled value that re-syncs when the prop changes. */
export function useDraft<T>(value: T) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return [draft, setDraft] as const;
}

/** Observed content-box width of an element (falls back to `initial`). */
export function useWidth<T extends HTMLElement>(initial: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setWidth(Math.round(w));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const prefix = /^[$€£¥₹]$/;
const tight = /^[%°′″‰]/;
/** Joins a formatted number with its unit (`$12`, `12%`, `12 ms`). */
export function withUnit(text: string, unit: string) {
  if (!unit) return text;
  if (prefix.test(unit))
    return text.startsWith('-') ? '-' + unit + text.slice(1) : unit + text;
  return tight.test(unit) ? text + unit : text + '\u202f' + unit;
}

const full = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const precise = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 });
/** Human readout: grouped thousands, ≤2 decimals, significant digits for tiny values. */
export function formatNumber(n: number) {
  if (!Number.isFinite(n)) return String(n);
  const abs = Math.abs(n);
  return abs > 0 && abs < 0.01 ? precise.format(n) : full.format(n);
}

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});
/** Axis tick label using the tick step to pick decimals. */
export function formatTick(n: number, step: number) {
  if (Math.abs(n) >= 1e4) return compact.format(n);
  const decimals = Math.min(
    6,
    Math.max(0, -Math.floor(Math.log10(Math.abs(step) || 1) + 1e-9)),
  );
  const text = n.toFixed(decimals);
  return text === '-0' || /^-0\.0*$/.test(text) ? text.slice(1) : text;
}

/** Rounded "nice" tick values covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5) {
  if (!(hi > lo)) {
    const pad = Math.abs(lo) * 0.1 || 1;
    lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const start = Math.floor(lo / step + 1e-9) * step;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2 && ticks.length < 50; v += step)
    ticks.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
  return { ticks, step, lo: start, hi: end };
}

/** Parses numeric-looking cells such as `1,234`, `$12.5`, `-4%`, `(300)`, `2.1M`. */
export function parseNumeric(text: string): number | undefined {
  let s = text.trim();
  if (!s) return;
  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1).trim();
  }
  const m =
    /^([-+−]?)\s*[$€£¥₹]?\s*([-+−]?)(\d[\d,]*(?:\.\d+)?|\.\d+)\s*(%|[kKmMbB])?$/.exec(
      s,
    );
  if (!m) return;
  if (m[1] && m[1] !== '+') sign = -sign;
  if (m[2] && m[2] !== '+') sign = -sign;
  const scale = { k: 1e3, m: 1e6, b: 1e9 }[m[4]?.toLowerCase() ?? ''] ?? 1;
  return sign * Number(m[3]!.replace(/,/g, '')) * scale;
}

/** Whether the element's resolved text color is light, i.e. a dark theme is active. */
export function isDark(el: Element | null): boolean {
  if (el && typeof getComputedStyle === 'function') {
    const color = getComputedStyle(el).color;
    const rgb = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(color);
    if (rgb) {
      const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number) as [
        number,
        number,
        number,
      ];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140;
    }
    const lab = /(?:ok)?(?:lab|lch)\(\s*([\d.]+)(%?)/.exec(color);
    if (lab) {
      const l = Number(lab[1]);
      return lab[2] || l > 1 ? l > 60 : l > 0.6;
    }
  }
  return (
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
      (typeof matchMedia === 'function' &&
        !document.documentElement.classList.contains('light') &&
        matchMedia('(prefers-color-scheme: dark)').matches))
  );
}

/** Re-renders when the color scheme may have changed (media query or `.dark` class). */
export function useSchemeVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    const media =
      typeof matchMedia === 'function'
        ? matchMedia('(prefers-color-scheme: dark)')
        : undefined;
    media?.addEventListener?.('change', bump);
    let observer: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(bump);
      for (const el of [document.documentElement, document.body])
        if (el)
          observer.observe(el, {
            attributes: true,
            attributeFilter: ['class', 'data-theme', 'style'],
          });
    }
    return () => {
      media?.removeEventListener?.('change', bump);
      observer?.disconnect();
    };
  }, []);
  return version;
}

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
