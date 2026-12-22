import type { Task } from './tasks';
// Deterministic SDK smoke tests. Never use these as model results.
export function fixture(task: Task) {
  const s = task.slider;
  if (s) {
    const formulas = [
      'x.value*18+5',
      '200-2*x.value',
      '55000+310*x.value',
      'x.value*1.8+32',
      'x.value*x.value',
    ];
    return (
      '<Slider min={0} max={50} value={x.value ?? ' +
      s.start +
      '} onChange={v => x.value = v}/><script>const x=signal(' +
      s.start +
      '); const y=computed(()=>' +
      formulas[Number(task.id.at(-1))] +
      '); function reset(){x.value=' +
      s.start +
      '}</script><MetricCard title="Result" value={y.value}/>' +
      (s.reset ? '<button onClick={reset}>Reset</button>' : '')
    );
  }
  if (task.metrics)
    return task.metrics
      .map((m) => '<MetricCard title="Value" value={' + m + '}/>')
      .join('');
  if (task.rows)
    return (
      '<Table><rows>' +
      task.rows
        .map(([n, a]) => '<item name="' + n + '" amount={' + a + '}/>')
        .join('') +
      '</rows></Table>'
    );
  return (
    '<LineChart><series>' +
    task
      .points!.map(
        (row, i) =>
          '<item name="Line ' +
          i +
          '"><data>' +
          row.map((v) => '<item>' + v + '</item>').join('') +
          '</data></item>',
      )
      .join('') +
    '</series></LineChart>'
  );
}
