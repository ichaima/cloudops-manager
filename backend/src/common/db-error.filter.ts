import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

// Transforme les erreurs PostgreSQL en réponses HTTP compréhensibles.
@Catch(QueryFailedError)
export class DbErrorFilter implements ExceptionFilter {
  catch(error: QueryFailedError, host: ArgumentsHost) {
    const code = (error.driverError as { code?: string }).code;
    const known: Record<string, string> = {
      '23505': 'Cette valeur existe déjà (nom, e-mail ou IP en double)',
      '23503': 'Opération impossible : des éléments liés existent ou la référence est inconnue',
    };
    // Valeur vide, hors limites ou mal formée : c'est la requête qui est fautive.
    if (['23502', '22003', '22P02'].includes(code ?? '')) {
      return host.switchToHttp().getResponse().status(400).json({ statusCode: 400, message: 'Valeur invalide ou manquante' });
    }
    const status = known[code ?? ''] ? 409 : 500;
    if (status === 500) console.error(error);
    host.switchToHttp().getResponse().status(status).json({ statusCode: status, message: known[code ?? ''] ?? 'Erreur interne' });
  }
}
