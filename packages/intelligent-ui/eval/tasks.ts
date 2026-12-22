export interface Task {
  id: string;
  request: string;
  metrics?: number[];
  points?: number[][];
  rows?: [string, number][];
  slider?: { start: number; move: number; result: number; reset: boolean };
}
export const tasks: Task[] = [];
const datasets = [
  [12, 18, 11, 25, 22, 31],
  [0, 5, 0, 8, 0, 13],
  [75.5, 58.75, 99, 105, 102, 100],
  [120, 120, 90, 90, 60, 60],
  [190, 160, 130, 100, 80, 50],
];
const names = ['North', 'East', 'South', 'West', 'Central', 'Online'];
const formulas = [
  ['每件 18 元，运费 5 元，计算总价', (x: number) => x * 18 + 5],
  ['本金 200，滑块为折扣百分比，显示折后金额', (x: number) => 200 - 2 * x],
  [
    '收入 86000，成本 31000，滑块为成本下降百分比，显示利润',
    (x: number) => 55000 + x * 310,
  ],
  [
    'Convert Celsius to Fahrenheit. Slider gives Celsius.',
    (x: number) => x * 1.8 + 32,
  ],
  ['边长为滑块值，求正方形面积', (x: number) => x * x],
] as const;
for (const [i, values] of datasets.entries()) {
  const rows = values.map((n, j): [string, number] => [names[j]!, n]);
  const sum = values.reduce((a, b) => a + b, 0);
  const points = values.map((x) => x + 10);
  const [desc, fn] = formulas[i]!;
  const start = 5 * i,
    move = 25 + 5 * i;
  tasks.push(
    {
      id: 'metrics-' + i,
      request:
        '用三个 MetricCard 依次显示以下数据的合计、最小值、最大值，保留原精度。' +
        values,
      metrics: [sum, Math.min(...values), Math.max(...values)],
    },
    {
      id: 'chart-' + i,
      request:
        '用一个 LineChart 逐点展示六个月的营收，命名为 Sales，按这个顺序输出数字标签 ' +
        values,
      points: [values],
    },
    {
      id: 'table-' + i,
      request:
        'Build a Table, streaming one item at a time. Preserve row order, names and amounts exactly. ' +
        JSON.stringify(rows),
      rows,
    },
    {
      id: 'compare-' + i,
      request:
        '以一个 LineChart 逐点画两条线，第一条实际数据为 ' +
        values +
        '，第二条是每个值加 10 的目标，顺序不变。',
      points: [values, points],
    },
    ...[false, true].map((reset) => ({
      id: (reset ? 'reset-' : 'slider-') + i,
      request:
        desc +
        '。用一个 Slider（0 到 50，初始 ' +
        start +
        '）与一个 MetricCard，滑动后结果实时更新，保留原精度。' +
        (reset
          ? '加一个按钮，点击还原初始值。'
          : '先输出可用的滑块，后输出 script。'),
      metrics: [fn(start)],
      slider: { start, move, result: fn(move), reset },
    })),
  );
}
