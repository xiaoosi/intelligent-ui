import { createRoot } from 'react-dom/client';
import { StreamRenderer } from '@xiaoosi/intelligent-ui';
import { dshComponents as components } from './components';
const el = document.getElementById('root')!;
const root = createRoot(el);
let previous = '',
  generation = 0,
  closed = false;
window.addEventListener('message', ({ source, data }) => {
  if (
    source !== parent ||
    data?.type !== 'iui:update' ||
    typeof data.code !== 'string' ||
    data.code.length > 64000
  )
    return;
  const { code, streaming } = data;
  if (closed && code === previous) return;
  if (closed || !code.startsWith(previous)) generation++;
  previous = code;
  closed = !streaming;
  root.render(
    <StreamRenderer key={generation} components={components} content={code} />,
  );
});
new ResizeObserver(() =>
  parent.postMessage(
    {
      type: 'iui:height',
      height: Math.ceil(
        Math.max(el.scrollHeight, el.getBoundingClientRect().height),
      ),
    },
    '*',
  ),
).observe(el);
