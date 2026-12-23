import { z } from 'zod';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import { formatNumber, withUnit } from './util';

export const Metric = defineComponent({
  name: 'Metric',
  description:
    'KPI readout card. value may be a number (auto-formatted) or preformatted string; delta is a short change note like "+12% MoM" colored by tone.',
  props: {
    label: z.string(),
    value: z.union([z.number(), z.string()]),
    unit: z.string().default(''),
    delta: z.string().default(''),
    tone: z.enum(['neutral', 'positive', 'negative']).default('neutral'),
  },
  component: ({ label, value, unit, delta, tone }) => {
    const text = typeof value === 'number' ? formatNumber(value) : value;
    return (
      <div className="iui-kit iui-card iui-metric">
        <span className="iui-label">{label}</span>
        <strong className="iui-metric-value">{withUnit(text, unit)}</strong>
        {delta && (
          <span className="iui-badge" data-tone={tone}>
            {delta}
          </span>
        )}
      </div>
    );
  },
});
