import 'dotenv/config';

/**
 * Configuration centralisée. Toute variable manquante en production fait
 * échouer le démarrage : mieux vaut une erreur claire qu'un JWT non signé.
 */
const required = ['DATABASE_URL', 'JWT_SECRET'];

export const isProd = process.env.NODE_ENV === 'production';

for (const key of required) {
  if (!process.env[key]) {
    // eslint-disable-next-line no-console
    console.error(`[config] Variable d'environnement manquante : ${key}`);
    if (isProd) process.exit(1);
  }
}

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  /* Origines autorisées : liste séparée par des virgules, ou « * ». */
  corsOrigins: (process.env.CORS_ORIGINS || '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
