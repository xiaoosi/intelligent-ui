import { useId, type CSSProperties } from 'react';
import { z } from 'zod';
import { defineComponent, event } from '@xiaoosi/intelligent-ui';
import { clamp, useDraft, withUnit } from './util';

function decimals(step: number) {
  const text = String(step);
  const exp = /e-(\d+)$/.exec(text);
  if (exp) return Math.min(8, Number(exp[1]));
  return Math.min(8, text.split('.')[1]?.length ?? 0);
}

export const Slider = defineComponent({
  name: 'Slider',
  description:
    'Labelled numeric range control with a live readout. Bind value to a signal and update it in onChange (e.g. onChange={v => rate.value = v}).',
  props: {
    label: z.string(),
    min: z.number().default(0),
    max: z.number().default(100),
    step: z.number().positive().default(1),
    value: z.number(),
    unit: z.string().default(''),
    onChange: event(z.number()),
  },
  component: ({ label, min, max, step, value, unit, onChange }) => {
    const id = useId();
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    const [draft, setDraft] = useDraft(value);
    const current = clamp(Number.isFinite(draft) ? draft : lo, lo, hi);
    const pct = hi > lo ? ((current - lo) / (hi - lo)) * 100 : 0;
    const text = withUnit(current.toFixed(decimals(step)), unit);
    return (
      <div
        className="iui-kit iui-slider"
        data-disabled={!onChange || undefined}
      >
        <div className="iui-row">
          <label className="iui-label" htmlFor={id}>
            {label}
          </label>
          <output className="iui-pill" htmlFor={id} aria-live="polite">
            {text}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={lo}
          max={hi}
          step={step}
          value={current}
          disabled={!onChange}
          aria-valuetext={text}
          style={{ '--pct': pct + '%' } as CSSProperties}
          onChange={(e) => {
            const next = Number(e.currentTarget.value);
            if (!Number.isFinite(next)) return;
            setDraft(next);
            onChange?.(next);
          }}
        />
      </div>
    );
  },
});
