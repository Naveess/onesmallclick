import { useState, type PointerEvent, type ReactNode } from "react";
import { Window } from "../../components/Window";
import { int } from "./bits";

// Prompt 398 (admin A, stage 4): one chart in a window of its own, for the Stats page. Bars for the range, and (when
// comparing) a stepped line for the same number of days before. Pointing at or tapping a day says its numbers at the
// top; "Day by day" on the page has every number in a table. Plain SVG, like bits.tsx's Bars.

interface ChartProps {
  id: string;
  title: string;
  values: number[];
  labels: string[];
  /** The days before, lined up day for day. */
  before?: { values: number[]; labels: string[] };
  tone?: "blue" | "orange";
  /** Said at the top until a day is pointed at, in place of the total and the most. */
  sum?: string;
  unit?: string;
  children?: ReactNode;
}

const SLOT = 12;

export function Chart({ id, title, values, labels, before, tone = "blue", sum, unit = "", children }: ChartProps) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...values, ...(before?.values ?? []));
  const most = Math.max(0, ...values);
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.min(values.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * values.length))));
  };
  const said =
    at === null || at >= values.length
      ? (sum ?? `${int(values.reduce((t, v) => t + v, 0))}${unit} · most ${int(most)}`)
      : `${labels[at]}: ${int(values[at])}${unit}${before ? ` · ${before.labels[at]}: ${int(before.values[at])}` : ""}`;
  return (
    <Window as="section" className="admin__card adm__chart" aria-labelledby={id}>
      <div className="adm__head">
        <h2 id={id} className="admin__h2">
          {title}
        </h2>
        <p className="adm__small">{said}</p>
      </div>
      <div className="adm__plot">
        <svg
          viewBox={`0 0 ${values.length * SLOT} 100`}
          preserveAspectRatio="none"
          className={`stats__svg stats__svg--${tone}`}
          role="img"
          aria-label={`${title}: ${values.map((v, i) => `${labels[i]} ${int(v)}`).join(", ")}`}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={() => setAt(null)}
        >
          {at !== null && <rect className="adm__plot-at" x={at * SLOT} y={0} width={SLOT} height={100} />}
          {values.map((v, i) => {
            const h = v > 0 ? Math.max(2, (v / max) * 96) : 0;
            return <rect key={i} x={i * SLOT + 2} y={100 - h} width={SLOT - 4} height={h} />;
          })}
          {before?.values.map((v, i) => {
            if (v <= 0) return null;
            const y = 100 - Math.max(2, (v / max) * 96);
            return (
              <g key={`b${i}`}>
                <rect className="adm__plot-edge" x={i * SLOT} y={y - 1.5} width={SLOT} height={5} />
                <rect className="adm__plot-was" x={i * SLOT} y={y} width={SLOT} height={2} />
              </g>
            );
          })}
        </svg>
        <div className="adm__axis">
          <span>{labels[0]}</span>
          <span>{labels[labels.length - 1]}</span>
        </div>
      </div>
      {children}
    </Window>
  );
}
