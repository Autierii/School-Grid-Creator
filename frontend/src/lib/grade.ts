import { DIAS, parseAula } from './api';
import type { Grade } from './types';

// Paleta das disciplinas na grade: tons suaves e distintos entre si.
const CORES = [
  'bg-brand-50 text-brand-800 ring-brand-200/70',
  'bg-emerald-50 text-emerald-800 ring-emerald-200/70',
  'bg-amber-50 text-amber-900 ring-amber-200/70',
  'bg-rose-50 text-rose-800 ring-rose-200/70',
  'bg-sky-50 text-sky-800 ring-sky-200/70',
  'bg-violet-50 text-violet-800 ring-violet-200/70',
  'bg-lime-50 text-lime-900 ring-lime-200/70',
  'bg-orange-50 text-orange-800 ring-orange-200/70',
  'bg-teal-50 text-teal-800 ring-teal-200/70',
  'bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200/70',
  'bg-cyan-50 text-cyan-800 ring-cyan-200/70',
  'bg-pink-50 text-pink-800 ring-pink-200/70',
];
export const COR_CHOQUE = 'bg-red-100 text-red-800 ring-red-300';

/** Mesma disciplina = mesma cor, em qualquer tela. */
export function corDa(texto: string) {
  let h = 0;
  for (const c of texto) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES[h % CORES.length];
}

export type Celula = { titulo: string; detalhe: string; cor: string; choque?: string } | null;
/** Uma tabela da grade: linhas = horários, colunas = dias (turma/professor) ou turmas (dia). */
export type Tabela = { nome: string; colunas: string[]; celulas: Record<string, Record<string, Celula>> };
/** Bloqueios por professor: conjunto de "dia|hora". */
export type Bloqueios = Record<string, Set<string>>;

/** Grades antigas do histórico não guardam os horários: usa a ordem das chaves. */
export function horariosDaGrade(grade: Grade) {
  const primeira = Object.values(grade)[0];
  return primeira ? Object.keys(primeira[DIAS[0]] ?? {}) : [];
}

/**
 * Problemas de cada aula: professor em duas turmas no mesmo horário ou em horário bloqueado.
 * Chave: "turma|dia|hora".
 */
export function choquesDa(grade: Grade, horarios: string[], bloqueios: Bloqueios = {}) {
  const ocupacao = new Map<string, string[]>();
  for (const turma of Object.keys(grade)) {
    for (const dia of DIAS) {
      for (const hora of horarios) {
        const prof = parseAula(grade[turma]?.[dia]?.[hora])?.professor;
        if (!prof) continue;
        const k = `${prof}|${dia}|${hora}`;
        ocupacao.set(k, [...(ocupacao.get(k) ?? []), turma]);
      }
    }
  }
  const choques = new Map<string, string>();
  for (const turma of Object.keys(grade)) {
    for (const dia of DIAS) {
      for (const hora of horarios) {
        const prof = parseAula(grade[turma]?.[dia]?.[hora])?.professor;
        if (!prof) continue;
        const outras = (ocupacao.get(`${prof}|${dia}|${hora}`) ?? []).filter(t => t !== turma);
        if (outras.length) choques.set(`${turma}|${dia}|${hora}`, `${prof} também está na turma ${outras.join(', ')} neste horário.`);
        else if (bloqueios[prof]?.has(`${dia}|${hora}`)) choques.set(`${turma}|${dia}|${hora}`, `${prof} marcou este horário como bloqueado.`);
      }
    }
  }
  return choques;
}

/** Troca duas aulas de lugar dentro da mesma turma. */
export function trocarAulas(grade: Grade, turma: string, a: { dia: string; hora: string }, b: { dia: string; hora: string }): Grade {
  const linha = structuredClone(grade[turma]);
  const va = linha[a.dia][a.hora];
  linha[a.dia][a.hora] = linha[b.dia][b.hora];
  linha[b.dia][b.hora] = va;
  return { ...grade, [turma]: linha };
}

/** A troca deixaria algum professor com choque ou em horário bloqueado? */
export function trocaLivre(grade: Grade, turma: string, a: { dia: string; hora: string }, b: { dia: string; hora: string }, bloqueios: Bloqueios = {}) {
  const ocupado = (prof: string, dia: string, hora: string) =>
    bloqueios[prof]?.has(`${dia}|${hora}`) ||
    Object.keys(grade).some(t => t !== turma && parseAula(grade[t]?.[dia]?.[hora])?.professor === prof);
  const pa = parseAula(grade[turma]?.[a.dia]?.[a.hora])?.professor;
  const pb = parseAula(grade[turma]?.[b.dia]?.[b.hora])?.professor;
  return !(pa && ocupado(pa, b.dia, b.hora)) && !(pb && ocupado(pb, a.dia, a.hora));
}

const celulaDaAula = (valor: string | undefined, choque?: string): Celula => {
  const aula = parseAula(valor);
  return aula && { titulo: aula.materia, detalhe: aula.professor, cor: choque ? COR_CHOQUE : corDa(aula.materia), choque };
};

export function porTurma(grade: Grade, horarios: string[], choques = new Map<string, string>()): Tabela[] {
  return Object.keys(grade).map(turma => {
    const celulas: Tabela['celulas'] = {};
    for (const dia of DIAS) {
      celulas[dia] = {};
      for (const hora of horarios) celulas[dia][hora] = celulaDaAula(grade[turma]?.[dia]?.[hora], choques.get(`${turma}|${dia}|${hora}`));
    }
    return { nome: turma, colunas: DIAS, celulas };
  });
}

/** Um quadro por dia com todas as turmas lado a lado (o formato do mural da sala dos professores). */
export function porDia(grade: Grade, horarios: string[], choques = new Map<string, string>()): Tabela[] {
  const turmas = Object.keys(grade);
  return DIAS.map(dia => {
    const celulas: Tabela['celulas'] = {};
    for (const turma of turmas) {
      celulas[turma] = {};
      for (const hora of horarios) celulas[turma][hora] = celulaDaAula(grade[turma]?.[dia]?.[hora], choques.get(`${turma}|${dia}|${hora}`));
    }
    return { nome: dia, colunas: turmas, celulas };
  });
}

export function porProfessor(grade: Grade, horarios: string[]): Tabela[] {
  const mapa = new Map<string, Tabela>();
  for (const turma of Object.keys(grade)) {
    for (const dia of DIAS) {
      for (const hora of horarios) {
        const aula = parseAula(grade[turma]?.[dia]?.[hora]);
        if (!aula?.professor) continue;
        let t = mapa.get(aula.professor);
        if (!t) {
          t = { nome: aula.professor, colunas: DIAS, celulas: Object.fromEntries(DIAS.map(d => [d, {}])) };
          mapa.set(aula.professor, t);
        }
        const atual = t.celulas[dia][hora];
        t.celulas[dia][hora] = atual
          ? { ...atual, detalhe: `${atual.detalhe}, ${turma}`, cor: COR_CHOQUE, choque: 'Duas turmas no mesmo horário.' }
          : { titulo: turma, detalhe: aula.materia, cor: corDa(aula.materia) };
      }
    }
  }
  return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

/** Baixa as tabelas como planilha CSV (separador ";" e BOM, abre direto no Excel em português). */
export function exportarExcel(nomeArquivo: string, tabelas: Tabela[], horarios: string[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const linhas: string[] = [];
  for (const t of tabelas) {
    linhas.push(esc(t.nome));
    linhas.push(['Horário', ...t.colunas].map(esc).join(';'));
    for (const hora of horarios) {
      linhas.push([hora, ...t.colunas.map(col => {
        const c = t.celulas[col]?.[hora];
        return c ? `${c.titulo} (${c.detalhe})` : '';
      })].map(esc).join(';'));
    }
    linhas.push('');
  }
  const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${nomeArquivo.replace(/[^\p{L}\p{N}\-_ ]+/gu, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
