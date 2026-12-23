"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { remove } from "@/actions/crud";

export default function RowActions({ resource, id, name, editHref }: { resource: string; id: number; name: string; editHref?: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="d-flex gap-2 justify-content-end align-items-center flex-wrap">
      {error && <span className="text-danger small" role="alert">{error}</span>}
      {editHref && <Link className="btn btn-sm btn-outline-secondary" href={editHref}>Modifier</Link>}
      <button className="btn btn-sm btn-outline-danger" disabled={pending}
        onClick={() => {
          if (!window.confirm(`Supprimer « ${name} » ? Cette action est définitive.`)) return;
          start(async () => setError((await remove(resource, id)).error));
        }}>
        Supprimer
      </button>
    </div>
  );
}
