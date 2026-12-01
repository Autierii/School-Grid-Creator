import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Commit em execução, mostrado em /api/health (o GitHub Actions confere depois do deploy).
 * No servidor vem do arquivo VERSAO que o deploy grava na raiz; em desenvolvimento, do git.
 */
export const VERSAO = (() => {
  for (const arquivo of [path.resolve(__dirname, '../../VERSAO'), path.resolve(__dirname, '../../../VERSAO')]) {
    try {
      return fs.readFileSync(arquivo, 'utf8').trim();
    } catch { /* tenta o próximo */ }
  }
  try {
    return execSync('git rev-parse HEAD', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'desconhecida';
  }
})();
