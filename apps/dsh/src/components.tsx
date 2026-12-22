import { defineComponent, event } from '@xiaoosi/intelligent-ui';
import { z } from 'zod';
import { LineChart } from './LineChart';
const num = z.number();
export const dshComponents = [
  LineChart,
  defineComponent({
    name: 'Range',
    props: {
      label: z.string(),
      min: num,
      max: num,
      step: num.positive(),
      value: num,
      onChange: event(num),
    },
    component: ({ label, min, max, step, value, onChange }) => (
      <label className="iui-control">
        {label}
        <output>{value}</output>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={!onChange}
          onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
        />
      </label>
    ),
  }),
  defineComponent({
    name: 'Wave',
    props: { amplitude: num.min(0).max(5), frequency: num.min(0).max(10) },
    component: ({ amplitude, frequency }) => (
      <svg role="img" aria-label="Sine wave" viewBox="0 0 600 200">
        <path stroke="currentColor" opacity=".3" d="M0 100H600M300 0V200" />
        <polyline
          stroke="#db552d"
          strokeWidth="2.5"
          fill="none"
          points={Array.from(
            { length: 601 },
            (_, i) =>
              i +
              ',' +
              (100 -
                19 *
                  amplitude *
                  Math.sin(((i - 300) * frequency * Math.PI) / 150)),
          ).join(' ')}
        />
      </svg>
    ),
  }),
  defineComponent({
    name: 'Bars',
    props: {
      rows: z
        .array(z.object({ label: z.string(), value: num.nonnegative() }))
        .max(80)
        .default([]),
    },
    component: ({ rows }) => {
      const max = Math.max(1, ...rows.map((row) => row.value));
      return (
        <div>
          {rows.map(({ label, value }, i) => (
            <div key={i}>
              {label}
              <output>{value}</output>
              <meter min={0} max={max} value={value} />
            </div>
          ))}
        </div>
      );
    },
  }),
];
