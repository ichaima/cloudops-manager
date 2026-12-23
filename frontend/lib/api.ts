import "server-only";

export class APIError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; token?: string };

// Seul le serveur Next.js appelle l'API : le navigateur ne voit jamais le jeton.
export async function api<T>(path: string, { method = "GET", body, token }: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch((process.env.API_URL ?? "http://localhost:3001") + path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      cache: "no-store",
    });
  } catch {
    throw new APIError("Impossible de se connecter à l'API", 503);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // class-validator renvoie un tableau de messages
    const message = Array.isArray(data.message) ? data.message.join(" · ") : data.message;
    throw new APIError(message ?? "Erreur inattendue", response.status);
  }
  return data as T;
}
