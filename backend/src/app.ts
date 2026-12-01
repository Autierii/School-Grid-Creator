import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './http';
import { schoolsRouter } from './routes/schools';
import { teachersRouter } from './routes/teachers';
import { subjectsRouter } from './routes/subjects';
import { classesRouter } from './routes/classes';
import { schedulesRouter } from './routes/schedules';
import { deployRouter, VERSAO } from './routes/deploy';

/** Monta o app Express (sem chamar `listen`, para facilitar testes). */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, versao: VERSAO });
  });

  app.use('/api', schoolsRouter, teachersRouter, subjectsRouter, classesRouter, schedulesRouter, deployRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada.' });
  });
  app.use(errorHandler);

  // Em produção (frontend já compilado), serve a interface no mesmo endereço da API.
  const web = [path.resolve(__dirname, '../../frontend/dist'), path.resolve(__dirname, '../../../frontend/dist')]
    .find((dir) => fs.existsSync(path.join(dir, 'index.html')));
  if (web) {
    app.use(express.static(web));
    app.get('/{*rota}', (_req, res) => {
      res.sendFile(path.join(web, 'index.html'));
    });
  }

  return app;
}
