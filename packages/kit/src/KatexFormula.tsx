import { useMemo, useRef } from 'react';
import katex from 'katex';
import { z } from 'zod';
import { defineComponent, type Definition } from '@xiaoosi/intelligent-ui';

export type FormulaOptions = {
  /**
   * `htmlAndMathml` (default) needs `katex/dist/katex.min.css` on the page.
   * `mathml` renders native browser MathML with no fonts or CSS, ideal for strict CSP iframes.
   */
  output?: 'htmlAndMathml' | 'mathml';
};

export function createFormula(options: FormulaOptions = {}): Definition {
  const output = options.output ?? 'htmlAndMathml';
  return defineComponent({
    name: 'Formula',
    description:
      'KaTeX math formula. Write LaTeX in tex without $ delimiters (e.g. tex="E = mc^2"); display={false} renders inline.',
    props: {
      tex: z.string().max(1000),
      display: z.boolean().default(true),
      caption: z.string().default(''),
    },
    component: ({ tex, display, caption }) => {
      // Keep the last valid render while a partial expression streams in.
      const last = useRef('');
      const html = useMemo(() => {
        const settings = {
          displayMode: display,
          output,
          strict: 'ignore' as const,
          trust: false,
        };
        try {
          last.current = katex.renderToString(tex, {
            ...settings,
            throwOnError: true,
          });
        } catch {
          if (!last.current)
            last.current = katex.renderToString(tex, {
              ...settings,
              throwOnError: false,
            });
        }
        return last.current;
      }, [tex, display]);
      const Tag = display ? 'figure' : 'span';
      return (
        <Tag
          className="iui-kit iui-formula"
          data-display={display || undefined}
        >
          <span
            className="iui-math"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {caption && display && (
            <figcaption className="iui-muted">{caption}</figcaption>
          )}
        </Tag>
      );
    },
  });
}

export const Formula = createFormula();
