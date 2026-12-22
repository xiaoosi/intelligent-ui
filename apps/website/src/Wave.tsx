import { Mafs, Coordinates, Plot } from 'mafs';
import 'mafs/core.css';
import katex from 'katex';
import 'katex/dist/katex.min.css';
export default function Wave({
  amplitude: a,
  frequency: b,
  phase: c,
}: {
  amplitude: number;
  frequency: number;
  phase: number;
}) {
  const formula = katex.renderToString(
    `y=${a}\\sin(${b}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}^\\circ)`,
    { throwOnError: false },
  );
  return (
    <div className="wave">
      <div dangerouslySetInnerHTML={{ __html: formula }} />
      <Mafs
        height={218}
        pan={false}
        zoom={false}
        viewBox={{ x: [-6, 6], y: [-3, 3], padding: 0 }}
        preserveAspectRatio={false}
      >
        <Coordinates.Cartesian />
        <Plot.OfX y={Math.sin} color="var(--muted)" style="dashed" />
        <Plot.OfX
          y={(x) => a * Math.sin(b * x + (c * Math.PI) / 180)}
          color="var(--accent)"
          weight={3}
        />
      </Mafs>
    </div>
  );
}
