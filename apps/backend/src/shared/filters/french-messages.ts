import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

// Messages que Nest, Express et class-validator écrivent en anglais : le client ne les voit qu'en français.
const LIBRARY_MESSAGE =
  /^(unauthorized|forbidden|not found|bad request|internal server error|payload too large|service unavailable|cannot [a-z]+ \/|throttlerexception|request entity too large|file too large|validation failed|unexpected |unterminated |expected property|.* json )/i;

const BY_STATUS: Record<number, string> = {
  400: 'La demande est illisible ou incomplète.',
  401: 'Veuillez vous connecter.',
  403: 'Vous n’avez pas accès à cette action.',
  404: 'Cette page ou cette ressource est introuvable.',
  413: 'Le fichier ou la demande est trop volumineux.',
  429: 'Trop de tentatives. Réessayez dans quelques minutes.',
  500: 'Erreur interne du serveur. Réessayez dans un instant.',
};

export function frenchMessage(status: number, message: unknown) {
  if (typeof message !== 'string' || !LIBRARY_MESSAGE.test(message)) return message;
  return BY_STATUS[status] ?? 'Une erreur est survenue.';
}

function messagesOf(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => [
    ...Object.entries(error.constraints ?? {}).map(([rule, message]) => {
      if (rule === 'whitelistValidation') return `Le champ « ${error.property} » n’est pas accepté.`;
      // Message par défaut : il commence par le nom technique du champ.
      const byDefault = message.startsWith(`${error.property} `) || /^(each value in|nested property|all) /.test(message);
      return byDefault ? `Le champ « ${error.property} » est invalide.` : message;
    }),
    ...messagesOf(error.children ?? []),
  ]);
}

export const frenchValidationException = (errors: ValidationError[]) =>
  new BadRequestException([...new Set(messagesOf(errors))]);
