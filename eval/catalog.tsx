import React from 'react';
import { z } from 'zod';
import { defineComponent, event } from '../dist/index.js';
import { chart } from '../demo/chart';
export const catalog = [
  defineComponent({
    name: 'Slider',
    description: 'Integer input. onChange emits the new number.',
    props: {
      min: z.number(),
      max: z.number(),
      value: z.number(),
      onChange: event(z.number()),
    },
    component: ({ min, max, value, onChange }) => (
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={!onChange}
        onChange={(e) => onChange?.(e.currentTarget.valueAsNumber)}
      />
    ),
  }),
  defineComponent({
    name: 'MetricCard',
    description: 'Display a numeric result.',
    props: { title: z.string(), value: z.number() },
    component: ({ title, value }) => (
      <article>
        {title}
        <output>{value}</output>
      </article>
    ),
  }),
  defineComponent({
    name: 'Table',
    description: 'Display rows in input order.',
    props: {
      rows: z
        .array(z.object({ name: z.string(), amount: z.number() }))
        .default([]),
    },
    component: ({ rows }) => (
      <table>
        <tbody>
          {rows.map(({ name, amount }, i) => (
            <tr key={i}>
              <td>{name}</td>
              <td>{amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ),
  }),
  chart,
];
