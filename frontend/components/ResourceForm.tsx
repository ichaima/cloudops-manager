"use client";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { save } from "@/actions/crud";

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "select" | "multiselect";
  options?: { value: string | number; label: string }[];
  value?: string | number | number[];
  required?: boolean;
  step?: string;
};

// Un seul formulaire pour toutes les ressources : la page décrit ses champs.
export default function ResourceForm({ resource, id, fields, back, title }: {
  resource: string; id?: number; fields: Field[]; back?: string; title: string;
}) {
  const [state, action, pending] = useActionState(save.bind(null, resource, id, fields, back), {});
  const ref = useRef<HTMLFormElement>(null);
  // On vide le formulaire après une création réussie ; en cas d'erreur la saisie est conservée.
  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);
  const form = (
    <form ref={ref} className="row g-3 p-3" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      startTransition(() => action(data));
    }}>
      {state.error && <p className="alert alert-danger py-2 mb-0" role="alert">{state.error}</p>}
      {state.success && <p className="alert alert-success py-2 mb-0" role="status">{state.success}</p>}
      {fields.map((f) => {
        const props = { id: `${resource}-${id ?? "new"}-${f.name}`, name: f.name, required: f.required ?? true };
        return (
          <div className="col-sm-6 col-lg-4" key={f.name}>
            <label className="form-label" htmlFor={props.id}>{f.label}</label>
            {f.type === "select" || f.type === "multiselect" ? (
              <select {...props} className="form-select" multiple={f.type === "multiselect"}
                required={f.type === "select" && props.required}
                defaultValue={(f.value ?? (f.type === "multiselect" ? [] : "")) as string}>
                {f.type === "select" && <option value="">Choisir</option>}
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input {...props} className="form-control" type={f.type ?? "text"} step={f.step} defaultValue={f.value as string} />
            )}
          </div>
        );
      })}
      <div className="col-12 d-flex gap-2">
        <button className="btn btn-primary" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        {id && back && <Link href={back} className="btn btn-outline-secondary">Annuler</Link>}
      </div>
    </form>
  );
  if (id) return <section className="card mb-4"><h2 className="h6 card-header">{title}</h2>{form}</section>;
  return (
    <details className="card mb-4">
      <summary className="card-header">{title}</summary>
      {form}
    </details>
  );
}
