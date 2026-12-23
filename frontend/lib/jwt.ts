import { jwtVerify } from "jose";

export async function verifyToken(token?: string) {
  if (!token) return null;
  try {
    const key = new TextEncoder().encode(process.env.JWT_SECRET);
    return (await jwtVerify(token, key)).payload;
  } catch {
    return null; // signature invalide ou jeton expiré
  }
}
