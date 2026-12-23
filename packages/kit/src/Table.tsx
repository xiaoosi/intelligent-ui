import { useMemo, useState } from 'react';
import { z } from 'zod';
import { defineComponent } from '@xiaoosi/intelligent-ui';
import { parseNumeric } from './util';

type Sort = { col: number; dir: 1 | -1 } | null;
const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});

export const Table = defineComponent({
  name: 'Table',
  description:
    'Compact data table with click-to-sort columns; numeric, currency and percent cells align and sort numerically. Stream rows as <rows><item><item>cell</item>…</item></rows>.',
  props: {
    title: z.string().default(''),
    columns: z.array(z.string()).min(1).max(8),
    rows: z.array(z.array(z.string())).max(100).default([]),
  },
  component: ({ title, columns, rows }) => {
    const [sort, setSort] = useState<Sort>(null);
    const numeric = useMemo(
      () =>
        columns.map((_, c) => {
          let seen = 0;
          for (const row of rows) {
            const cell = row[c]?.trim();
            if (!cell || cell === '—' || cell === '-') continue;
            if (parseNumeric(cell) === undefined) return false;
            seen++;
          }
          return seen > 0;
        }),
      [columns, rows],
    );
    const sorted = useMemo(() => {
      const list = rows.map((row, i) => ({ row, i }));
      if (!sort) return list;
      const { col, dir } = sort;
      const num = numeric[col];
      return list.sort((a, b) => {
        const x = a.row[col] ?? '';
        const y = b.row[col] ?? '';
        let r: number;
        if (num) {
          const p = parseNumeric(x);
          const q = parseNumeric(y);
          // Blank cells always sink to the bottom.
          if (p === undefined || q === undefined)
            return p === q ? a.i - b.i : p === undefined ? 1 : -1;
          r = p - q;
        } else r = collator.compare(x, y);
        return r * dir || a.i - b.i;
      });
    }, [rows, sort, numeric]);
    const toggle = (col: number) =>
      setSort((s) =>
        s?.col !== col
          ? { col, dir: 1 }
          : s.dir === 1
            ? { col, dir: -1 }
            : null,
      );
    return (
      <figure className="iui-kit iui-card iui-table">
        {title && (
          <div className="iui-head">
            <span className="iui-title">{title}</span>
            <span className="iui-muted">
              {rows.length} {rows.length === 1 ? 'row' : 'rows'}
            </span>
          </div>
        )}
        <div
          className="iui-scroll"
          tabIndex={0}
          role="region"
          aria-label={title || 'Table'}
        >
          <table>
            <thead>
              <tr>
                {columns.map((name, c) => {
                  const dir = sort?.col === c ? sort.dir : 0;
                  return (
                    <th
                      key={c}
                      scope="col"
                      data-num={numeric[c] || undefined}
                      aria-sort={
                        dir === 1
                          ? 'ascending'
                          : dir === -1
                            ? 'descending'
                            : 'none'
                      }
                    >
                      <button type="button" onClick={() => toggle(c)}>
                        {name}
                        <span
                          className="iui-sort"
                          aria-hidden="true"
                          data-dir={dir || undefined}
                        >
                          {dir === 1 ? '↑' : dir === -1 ? '↓' : '↕'}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ row, i }) => (
                <tr key={i}>
                  {columns.map((_, c) => (
                    <td key={c} data-num={numeric[c] || undefined}>
                      {row[c] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td className="iui-wait" colSpan={columns.length}>
                    Waiting for rows…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </figure>
    );
  },
});
