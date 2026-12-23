import { useEffect, useRef, useState, type ReactNode } from 'react';
declare const FRAME_HTML: string;
export const inject = ['slots'];
type FenceProps = { code: string; streaming: boolean; children?: ReactNode };
function Fence({ code, streaming, children }: FenceProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, resize] = useState(150);
  const [source, toggle] = useState(false);
  function send() {
    ref.current?.contentWindow?.postMessage(
      { type: 'iui:update', code, streaming },
      '*',
    );
  }
  useEffect(() => {
    function receive(e: MessageEvent) {
      if (
        !ref.current ||
        e.source !== ref.current.contentWindow ||
        e.data?.type !== 'iui:height' ||
        !Number.isFinite(e.data.height) ||
        e.data.height <= 0
      )
        return;
      resize(Math.max(56, Math.min(4000, Math.ceil(e.data.height))));
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  useEffect(send, [code, streaming]);
  if (code.length > 64000) return children;
  return (
    <div style={{ marginBlock: 12 }}>
      <iframe
        title="Intelligent UI"
        ref={ref}
        sandbox="allow-scripts"
        loading="lazy"
        srcDoc={FRAME_HTML}
        onLoad={send}
        style={{
          width: '100%',
          border: 0,
          height,
          display: source ? 'none' : 'block',
        }}
      />
      <button
        type="button"
        onClick={() => toggle(!source)}
        style={{
          fontSize: 12,
          opacity: 0.75,
          border: 0,
          background: 'transparent',
          color: 'inherit',
          cursor: 'pointer',
          padding: '5px 0',
        }}
      >
        {source ? 'Preview' : 'Source'}
      </button>
      {source && children}
    </div>
  );
}
type Slots = {
  inject(name: string, mount: () => unknown): void;
  register(
    options: { name: string; key: string; id: string },
    component: typeof Fence,
  ): unknown;
};
export function apply({ slots }: { slots: Slots }) {
  const name = 'conversation.chat.markdown.fence';
  slots.inject(name, () =>
    slots.register(
      { name, key: 'intelligent-ui', id: '@xiaoosi/dsh-intelligent-ui/inline' },
      Fence,
    ),
  );
}
