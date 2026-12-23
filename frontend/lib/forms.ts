import type { Field } from "@/components/ResourceForm";
import type { Project, Server } from "./types";

export const options = (values: string[]) => values.map((v) => ({ value: v, label: v }));
export const byName = (list: { id: number; name: string }[]) => list.map((x) => ({ value: x.id, label: x.name }));

// Ne garde que les paramètres remplis pour construire la requête à l'API.
export function query(params: Record<string, string | undefined>, keys: string[]) {
  const q = new URLSearchParams();
  for (const key of keys) if (params[key]) q.set(key, params[key]!);
  return q.size ? `?${q}` : "";
}

export const serverFields = (projects: Project[], s?: Server): Field[] => [
  { name: "name", label: "Nom", value: s?.name },
  { name: "provider", label: "Fournisseur", type: "select", options: options(["OVH", "AWS", "Azure", "GCP", "Hetzner", "DigitalOcean"]), value: s?.provider },
  { name: "region", label: "Région", value: s?.region },
  { name: "cpu", label: "CPU (vCPU)", type: "number", value: s?.cpu },
  { name: "ram", label: "RAM (Go)", type: "number", value: s?.ram },
  { name: "storage", label: "Stockage (Go)", type: "number", value: s?.storage },
  { name: "ip", label: "Adresse IP", value: s?.ip },
  { name: "status", label: "Statut", type: "select", options: options(["RUNNING", "OFFLINE", "MAINTENANCE"]), value: s?.status ?? "RUNNING" },
  { name: "projectId", label: "Projet", type: "select", options: byName(projects), value: s?.projectId },
];
