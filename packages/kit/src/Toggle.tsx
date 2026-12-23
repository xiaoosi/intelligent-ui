import { useId } from 'react';
import { z } from 'zod';
import { defineComponent, event } from '@xiaoosi/intelligent-ui';
import { useDraft } from './util';

export const Toggle = defineComponent({
  name: 'Toggle',
  description:
    'On/off switch with an optional detail hint such as "+$35". Bind checked to a boolean signal and flip it in onChange.',
  props: {
    label: z.string(),
    detail: z.string().default(''),
    checked: z.boolean(),
    onChange: event(z.boolean()),
  },
  component: ({ label, detail, checked, onChange }) => {
    const id = useId();
    const [draft, setDraft] = useDraft(checked);
    return (
      <div
        className="iui-kit iui-toggle"
        data-disabled={!onChange || undefined}
      >
        <span className="iui-toggle-text">
          <span className="iui-label" id={id}>
            {label}
          </span>
          {detail && <span className="iui-detail">{detail}</span>}
        </span>
        <button
          type="button"
          role="switch"
          className="iui-switch"
          aria-checked={draft}
          aria-labelledby={id}
          disabled={!onChange}
          onClick={() => {
            setDraft(!draft);
            onChange?.(!draft);
          }}
        >
          <span className="iui-thumb" />
        </button>
      </div>
    );
  },
});
