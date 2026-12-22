import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
let counter = 0;
mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  themeVariables: {
    fontFamily: 'Geist, sans-serif',
    primaryColor: '#fff6ee',
    primaryBorderColor: '#db693d',
    primaryTextColor: '#302721',
    lineColor: '#898177',
    actorBkg: '#fff5ec',
    actorBorder: '#da6d47',
    signalColor: '#42352d',
  },
});
export default function Diagram({ source }: { source: string }) {
  const [img, setImg] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!source.includes('\n')) return;
    let live = true;
    const id = 'graph' + ++counter;
    const draw = async () => {
      try {
        if (
          !/^(flowchart LR|sequenceDiagram)\s/.test(source) ||
          /%%|click |https?:|<[^-]/i.test(source)
        )
          throw Error();
        await mermaid.parse(source);
        if (!live) return;
        const { svg } = await mermaid.render(id, source);
        if (live) {
          setImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
          setError(false);
        }
      } catch {
        if (live) setError(true);
      }
    };
    void draw();
    return () => {
      live = false;
    };
  }, [source]);
  return (
    <div className="diagram">
      {img && <img src={img} alt="Payment architecture diagram" />}
      {error && <p role="alert">Waiting for a valid payment diagram</p>}
    </div>
  );
}
