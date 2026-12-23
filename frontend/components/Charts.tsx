import type { Point } from "@/lib/types";

const time = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { timeZone: process.env.APP_TIMEZONE ?? "Africa/Tunis" });

// Courbes CPU/RAM dessinées en SVG, sans bibliothèque.
export function LineChart({ points }: { points: Point[] }) {
  if (points.length < 2) return <p className="text-secondary">Les premières mesures arrivent dans quelques secondes.</p>;
  const x = (i: number) => 40 + (i / (points.length - 1)) * 550;
  const y = (v: number) => 180 - v * 1.7;
  const line = (key: "cpuUsage" | "ramUsage") => points.map((p, i) => `${x(i)},${y(p[key])}`).join(" ");
  return (
    <figure className="mb-0">
      <svg viewBox="0 0 600 200" className="w-100" role="img" aria-label="Évolution du CPU et de la RAM en pourcentage">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1="40" x2="590" y1={y(v)} y2={y(v)} className="grid-line" />
            <text x="32" y={y(v) + 4} textAnchor="end" className="axis">{v}</text>
          </g>
        ))}
        <polyline points={line("cpuUsage")} className="curve cpu" />
        <polyline points={line("ramUsage")} className="curve ram" />
        <text x="40" y="198" className="axis">{time(points[0].timestamp)}</text>
        <text x="590" y="198" textAnchor="end" className="axis">{time(points[points.length - 1].timestamp)}</text>
      </svg>
      <figcaption className="d-flex gap-3 small">
        <span className="legend cpu">CPU (%)</span>
        <span className="legend ram">RAM (%)</span>
      </figcaption>
    </figure>
  );
}

export function BarChart({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data);
  if (!entries.length) return <p className="text-secondary mb-0">Rien à afficher.</p>;
  const max = Math.max(...entries.map(([, v]) => v));
  return (
    <ul className="list-unstyled mb-0">
      {entries.map(([label, value]) => (
        <li key={label} className="d-flex align-items-center gap-2 mb-2">
          <span className="bar-label">{label}</span>
          <span className="flex-grow-1"><span className="bar" style={{ width: `${(value / max) * 100}%` }} /></span>
          <strong>{value}</strong>
        </li>
      ))}
    </ul>
  );
}
