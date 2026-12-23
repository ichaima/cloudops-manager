import { NotFoundException } from '@nestjs/common';

export async function orNotFound<T>(promise: Promise<T | null>, label: string): Promise<T> {
  const found = await promise;
  if (!found) throw new NotFoundException(`${label} introuvable`);
  return found;
}
