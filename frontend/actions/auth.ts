"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { createSession, destroySession, getToken } from "@/lib/auth";
import type { FormState } from "./crud";

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

async function signIn(email: string, password: string) {
  const { access_token } = await api<{ access_token: string }>("/auth/login", { method: "POST", body: { email, password } });
  await createSession(access_token);
}

export async function login(_: FormState, data: FormData): Promise<FormState> {
  try {
    await signIn(text(data, "email"), String(data.get("password") ?? ""));
  } catch (e) {
    return { error: (e as Error).message };
  }
  redirect("/");
}

export async function register(_: FormState, data: FormData): Promise<FormState> {
  const email = text(data, "email");
  const password = String(data.get("password") ?? "");
  try {
    await api("/auth/register", { method: "POST", body: { email, password, fullName: text(data, "fullName") } });
    await signIn(email, password);
  } catch (e) {
    return { error: (e as Error).message };
  }
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  const newPassword = String(data.get("newPassword") ?? "");
  try {
    await api("/auth/me", {
      method: "PATCH",
      token: await getToken(),
      body: {
        fullName: text(data, "fullName"),
        ...(newPassword && { newPassword, currentPassword: String(data.get("currentPassword") ?? "") }),
      },
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  return { success: "Profil enregistré" };
}
