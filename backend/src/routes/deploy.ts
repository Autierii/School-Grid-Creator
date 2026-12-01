import { execSync, spawn } from 'node:child_process';
import { timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { HttpError } from '../http';

export const deployRouter = Router();

/** Raiz do repositório (onde fica scripts/deploy.ps1), em dev (src/) ou compilado (dist/src/). */
const RAIZ = [path.resolve(__dirname, '../../..'), path.resolve(__dirname, '../../../..')]
  .find(dir => fs.existsSync(path.join(dir, 'scripts', 'deploy.ps1')));

/** Commit que está rodando: o GitHub Actions espera ele virar o da main depois do deploy. */
export const VERSAO = (() => {
  try {
    return execSync('git rev-parse HEAD', { cwd: RAIZ ?? __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'desconhecida';
  }
})();

function tokenValido(recebido: string, esperado: string) {
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Chamado pelo GitHub Actions quando a main muda: roda scripts/deploy.ps1 em segundo plano,
 * que atualiza o código, compila e reinicia este servidor. Só existe com DEPLOY_TOKEN no .env.
 */
deployRouter.post('/deploy', (req, res) => {
  const esperado = process.env.DEPLOY_TOKEN?.trim();
  if (!esperado || !RAIZ || process.platform !== 'win32') throw new HttpError(404, 'Rota não encontrada.');
  const recebido = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!tokenValido(recebido, esperado)) throw new HttpError(401, 'Token inválido.');

  // Processo independente: continua rodando quando o script derrubar este servidor.
  spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(RAIZ, 'scripts', 'deploy.ps1')], {
    cwd: RAIZ,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  }).unref();
  res.status(202).json({ ok: true, versaoAtual: VERSAO });
});
