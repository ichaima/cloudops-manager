import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

// Supprime les espaces autour des textes avant la validation (les mots de passe sont conservés tels quels).
@Injectable()
export class TrimPipe implements PipeTransform {
  transform(value: unknown, { type }: ArgumentMetadata) {
    if (type !== 'body' || !value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([key, v]) =>
      [key, typeof v === 'string' && !/password/i.test(key) ? v.trim() : v]));
  }
}
