import Link from "next/link";
import type { Field } from "./ResourceForm";

// Formulaire GET : les filtres vivent dans l'URL (comme le catalogue vu en classe).
export default function Filters({ path, fields }: { path: string; fields: Field[] }) {
  return (
    <form action={path} className="row g-2 align-items-end mb-4">
      {fields.map((f) => (
        <div className="col-6 col-md-3" key={f.name}>
          <label className="form-label" htmlFor={`f-${f.name}`}>{f.label}</label>
          {f.options ? (
            <select key={String(f.value)} className="form-select" id={`f-${f.name}`} name={f.name} defaultValue={f.value as string}>
              <option value="">Tous</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <input key={String(f.value)} className="form-control" id={`f-${f.name}`} name={f.name} defaultValue={f.value as string} />
          )}
        </div>
      ))}
      <div className="col-auto d-flex gap-2">
        <button className="btn btn-dark">Filtrer</button>
        <Link className="btn btn-outline-secondary" href={path}>Effacer</Link>
      </div>
    </form>
  );
}
