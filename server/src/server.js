import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { prisma } from './prisma.js';
import authRoutes from './routes/auth.js';
import profileRoutes, { usersRouter } from './routes/profiles.js';
import attemptRoutes from './routes/attempts.js';
import extrasRoutes from './routes/extras.js';
import courseworkRoutes from './routes/coursework.js';

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      /* Requêtes sans Origin (curl, health checks) : autorisées. */
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      /* Origine inconnue : on répond normalement, mais sans en-tête CORS, donc
         le navigateur bloque. Lever une erreur ici produisait un 500 « erreur
         interne » alors que le serveur n'était pas en cause, et brouillait le
         diagnostic d'un simple oubli dans CORS_ORIGINS. */
      // eslint-disable-next-line no-console
      console.warn(`[cors] origine refusée : ${origin}`);
      return callback(null, false);
    },
    credentials: false,
  }),
);

/* Les captures et les TP sont envoyés en base64 : on relève la limite du body
   parser (10 Mo de PDF ≈ 13,4 Mo une fois encodé). */
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'up', time: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'down' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/users', usersRouter);
app.use('/api/attempts', attemptRoutes);
app.use('/api/extras', extrasRoutes);
app.use('/api/coursework', courseworkRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Route inconnue.' }));

// eslint-disable-next-line no-unused-vars
app.use((error, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error('[api] erreur non gérée:', error);
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Charge utile trop volumineuse.' });
  }
  return res.status(500).json({ error: 'Erreur interne du serveur.' });
});

const server = app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[api] écoute sur le port ${config.port}`);
});

/* Arrêt propre : Render envoie SIGTERM lors des redéploiements. */
async function shutdown(signal) {
  // eslint-disable-next-line no-console
  console.log(`[api] ${signal} reçu, arrêt en cours…`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
