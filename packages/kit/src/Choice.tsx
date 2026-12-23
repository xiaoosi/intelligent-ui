import { useId, useRef, type KeyboardEvent } from 'react';
import { z } from 'zod';
import { defineComponent, event } from '@xiaoosi/intelligent-ui';
import { clamp, useDraft } from './util';

export const Choice = defineComponent({
  name: 'Choice',
  description:
    'Segmented single-choice control. value is the selected option index; onChange receives the new index.',
  props: {
    label: z.string().default(''),
    options: z.array(z.string()).min(1).max(12),
    value: z.number().int().min(0),
    onChange: event(z.number()),
  },
  component: ({ label, options, value, onChange }) => {
    const id = useId();
    const group = useRef<HTMLDivElement>(null);
    const [draft, setDraft] = useDraft(value);
    const selected = clamp(draft, 0, options.length - 1);
    const pick = (i: number, focus = false) => {
      if (!onChange) return;
      const next = (i + options.length) % options.length;
      if (focus)
        group.current
          ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
          [next]?.focus();
      if (next === selected) return;
      setDraft(next);
      onChange(next);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const step =
        e.key === 'ArrowRight' || e.key === 'ArrowDown'
          ? 1
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
            ? -1
            : 0;
      if (step) {
        e.preventDefault();
        pick(selected + step, true);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        pick(e.key === 'Home' ? 0 : options.length - 1, true);
      }
    };
    return (
      <div
        className="iui-kit iui-choice"
        data-disabled={!onChange || undefined}
      >
        {label && (
          <span className="iui-label" id={id}>
            {label}
          </span>
        )}
        <div
          ref={group}
          className="iui-segments"
          role="radiogroup"
          aria-labelledby={label ? id : undefined}
          aria-disabled={!onChange || undefined}
          onKeyDown={onKeyDown}
        >
          {options.map((option, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={i === selected}
              tabIndex={i === selected ? 0 : -1}
              disabled={!onChange}
              onClick={() => pick(i)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  },
});
