"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { Field } from "@/components/ResourceForm";

export type FormState = { error?: string; success?: string };

// Liste blanche : une Server Action est appelable depuis le navigateur, on vérifie ses arguments.
const RESOURCES = ["projects", "teams", "environments", "servers", "applications", "users", "alert-rules"];

function check(resource: string, id?: number) {
  if (!RESOURCES.includes(resource) || (id !== undefined && !Number.isInteger(id))) throw new Error("Requête invalide");
}

export async function save(resource: string, id: number | undefined, fields: Field[], back: string | undefined, _: FormState, data: FormData): Promise<FormState> {
  check(resource, id);
  const body: Record<string, unknown> = {};
  for (const { name, type } of fields) {
    if (type === "multiselect") body[name] = data.getAll(name).map(Number);
    else {
      const value = String(data.get(name) ?? "").trim();
      if (type === "password" && !value) continue; // mot de passe inchangé
      body[name] = type === "number" || name.endsWith("Id") ? Number(value) : value;
    }
  }
  try {
    await api(`/${resource}${id ? `/${id}` : ""}`, { method: id ? "PATCH" : "POST", body, token: await getToken() });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  if (back) redirect(back);
  return { success: "Enregistré" };
}

export async function remove(resource: string, id: number): Promise<FormState> {
  check(resource, id);
  try {
    await api(`/${resource}/${id}`, { method: "DELETE", token: await getToken() });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function changeAlert(id: number, action: "acknowledge" | "resolve") {
  if (!Number.isInteger(id) || !["acknowledge", "resolve"].includes(action)) throw new Error("Requête invalide");
  try {
    await api(`/alerts/${id}/${action}`, { method: "PATCH", token: await getToken() });
  } catch {
    // l'alerte a changé entre-temps : la page rafraîchie montre son état réel
  }
  revalidatePath("/", "layout");
}
