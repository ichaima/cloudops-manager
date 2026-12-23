import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { api, APIError } from "./api";
import type { User } from "./types";

export const COOKIE = "cloudops_session";

export async function createSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // illisible depuis le JavaScript du navigateur
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true", // true seulement derrière HTTPS
    path: "/",
    maxAge: 60 * 60 * 8, // même durée que le JWT
  });
}
export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
export async function getToken() {
  return (await cookies()).get(COOKIE)?.value;
}

// cache() : un seul appel à /auth/me par requête, même si plusieurs composants le demandent.
export const getUser = cache(async (): Promise<User | null> => {
  const token = await getToken();
  if (!token) return null;
  try {
    return await api<User>("/auth/me", { token });
  } catch (e) {
    if (e instanceof APIError && e.status === 401) return null;
    throw e;
  }
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
export const canOperate = (user: User) => user.role !== "VIEWER"; // Admin et DevOps
export const isAdmin = (user: User) => user.role === "ADMIN";

export async function get<T>(path: string) {
  await requireUser();
  return api<T>(path, { token: await getToken() });
}
