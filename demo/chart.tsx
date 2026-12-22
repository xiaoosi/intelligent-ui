import React from 'react';
import { z } from 'zod';
import { defineComponent } from '../dist/index.js';

export const chartControls = `<section>
  <h2>收入预测</h2>
  <Slider min={0} max={50}
    value={rate.value ?? 10}>
    <onChange>{v => rate.value = v}</onChange>
  </Slider>
  <strong>增长率 {rate.value ?? 10}%</strong>
</section>`;

export const chartData = `<script>
  const rate = signal(10)
  function predict(x) {
    return x * (1 + rate.value / 100)
  }
</script>
<LineChart>
  <series>
    <item name="原始收入">
      <data>
        <item>100</item>
        <item>140</item>
        <item>120</item>
        <item>175</item>
        <item>155</item>
        <item>200</item>
      </data>
    </item>
    <item name="预测收入">
      <data>
        <item>{predict(100)}</item>
        <item>{predict(140)}</item>
        <item>{predict(120)}</item>
        <item>{predict(175)}</item>
        <item>{predict(155)}</item>
        <item>{predict(200)}</item>
      </data>
    </item>
  </series>
</LineChart>`;

const series = z.object({
  name: z.string(),
  data: z.array(z.number()).default([]),
});
const colors = ['#83918b', '#2563eb'];
export const chart = defineComponent({
  name: 'LineChart',
  props: { series: z.array(series).default([]) },
  component: ({ series }) => (
    <div className="chart">
      <svg viewBox="0 0 360 185" role="img" aria-label="月收入对比">
        {[0, 100, 200, 300].map((v) => (
          <g key={v} transform={'translate(0,' + (155 - v * 0.47) + ')'}>
            <text x={0} y={4}>
              {v}
            </text>
            <path d="M30 0H350" stroke="#e2e9e4" />
          </g>
        ))}
        {[1, 2, 3, 4, 5, 6].map((m) => (
          <text key={m} x={32 + (m - 1) * 60} y={178}>
            {m}月
          </text>
        ))}
        {series.map(({ name, data }, i) => (
          <g key={name} aria-label={name} fill={colors[i]}>
            <polyline
              stroke={colors[i]}
              strokeWidth={3}
              fill="none"
              points={data
                .map((v, j) => [40 + 60 * j, 155 - v * 0.47].join(','))
                .join(' ')}
            />
            {data.map((v, j) => (
              <circle
                key={j}
                cx={40 + 60 * j}
                cy={155 - v * 0.47}
                r={4}
                data-value={Math.round(v * 100) / 100}
              >
                <title>{Math.round(v * 100) / 100}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      {series.map(({ name, data }, i) => (
        <b key={name} style={{ color: colors[i] }}>
          ● {name}　{data.length ? Math.round(data.at(-1)! * 100) / 100 : '—'}
        </b>
      ))}
    </div>
  ),
});
