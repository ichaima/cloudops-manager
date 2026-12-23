import { HttpException } from '@nestjs/common';

// Anti force brute : 5 échecs pour une adresse bloquent ses connexions pendant 1 minute.
// En mémoire : suffisant pour une seule instance de l'API.
export class LoginLimiter {
  private failures = new Map<string, { count: number; until: number }>();
  constructor(private max = 5, private windowMs = 60_000) {}

  check(email: string, now = Date.now()) {
    const entry = this.failures.get(email);
    if (entry && now >= entry.until) this.failures.delete(email);
    else if (entry && entry.count >= this.max) throw new HttpException('Trop de tentatives. Réessayez dans une minute.', 429);
  }
  fail(email: string, now = Date.now()) {
    const count = (this.failures.get(email)?.count ?? 0) + 1;
    this.failures.set(email, { count, until: now + this.windowMs });
  }
  reset(email: string) {
    this.failures.delete(email);
  }
}
