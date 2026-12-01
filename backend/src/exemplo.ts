/**
 * Escola de exemplo realista (8 turmas, 17 professores, 10 disciplinas e dezenas
 * de restrições), usada pelo botão "Experimentar com uma escola de exemplo" e pelo `npm run seed`.
 */
import { PrismaClient } from '@prisma/client';
import { DIAS, Indisponibilidade } from './generator';

export const NOME_ESCOLA_EXEMPLO = 'Escola Exemplo (Turno Manhã)';

export const HORARIOS = [
  '7h - 7h45',
  '7h45 - 8h30',
  '8h50 - 9h35',
  '9h35 - 10h20',
  '10h20 - 11h05',
  '11h05 - 11h50',
];
const [A1, A2, A3, A4, A5, A6] = HORARIOS;

const DISCIPLINAS = [
  { name: 'Português', sigla: 'PORT' },
  { name: 'Matemática', sigla: 'MAT' },
  { name: 'Inglês', sigla: 'ING' },
  { name: 'História', sigla: 'HIST' },
  { name: 'Geografia', sigla: 'GEO' },
  { name: 'Ciências', sigla: 'CIE' },
  { name: 'Artes', sigla: 'ART' },
  { name: 'Educação Física', sigla: 'EF' },
  { name: 'Informática', sigla: 'INF' },
  { name: 'Leitura', sigla: 'LEI' },
];

type Atribuicao = [professor: string, sigla: string, aulas: number];

// Disciplinas comuns a todas as turmas
const COMUNS: Atribuicao[] = [
  ['Juliana S', 'ART', 2],
  ['Rafael', 'EF', 3],
  ['Marcos', 'INF', 1],
  ['Raimundo', 'LEI', 1],
];

const TURMAS: Record<string, Atribuicao[]> = {
  '6A': [['Juliana', 'PORT', 5], ['Dani', 'MAT', 5], ['Elisangela', 'ING', 2], ['Mikhail', 'HIST', 4], ['Ana Paula', 'GEO', 3], ['Aparecida', 'CIE', 4]],
  '6B': [['Juliana', 'PORT', 5], ['Dani', 'MAT', 5], ['Elisangela', 'ING', 2], ['Cida', 'HIST', 4], ['Ana Paula', 'GEO', 3], ['Aparecida', 'CIE', 4]],
  '7A': [['Denise', 'PORT', 5], ['Dani', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 4], ['Ana Paula', 'GEO', 3], ['Aline', 'CIE', 4]],
  '7B': [['Denise', 'PORT', 5], ['Eliane', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 4], ['Ana Paula', 'GEO', 3], ['Aline', 'CIE', 4]],
  '8A': [['Juliana', 'PORT', 5], ['Eliane', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 3], ['Ana Paula', 'GEO', 4], ['Aline', 'CIE', 4]],
  '8B': [['Denise', 'PORT', 5], ['Eliane', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 3], ['Ana Paula', 'GEO', 4], ['Aline', 'CIE', 4]],
  '9A': [['Juliana', 'PORT', 5], ['Dan', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 3], ['Ana Paula', 'GEO', 4], ['Aline', 'CIE', 4]],
  '9B': [['Juliana', 'PORT', 5], ['Dani', 'MAT', 5], ['Andreia', 'ING', 2], ['Mikhail', 'HIST', 3], ['Robson', 'GEO', 4], ['Aline', 'CIE', 4]],
};

/** Bloqueia os horários informados em cada um dos dias. */
const bloquear = (dias: string[], horas: string[]): Indisponibilidade[] =>
  dias.flatMap(dia => horas.map(hora => ({ dia, hora })));

const [SEG, TER, QUA, QUI, SEX] = DIAS;

const RESTRICOES: Record<string, Indisponibilidade[]> = {
  'Juliana': [...bloquear([SEG, TER], [A5, A6]), ...bloquear([QUI], [A1])],
  'Denise': [...bloquear([SEG, TER, QUA], [A1, A2, A3]), ...bloquear([QUA], [A4]), ...bloquear([SEG, TER], [A5, A6])],
  'Dani': bloquear([SEG, QUA], [A5, A6]),
  'Eliane': bloquear([SEX], [A5, A6]),
  'Andreia': bloquear([QUA, QUI], [A6]),
  'Elisangela': [...bloquear(DIAS, [A1, A2, A3, A4]), ...bloquear([SEX], [A5, A6])],
  'Cida': bloquear(DIAS, [A1, A2, A3]),
  'Mikhail': bloquear([TER], [A1, A2]),
  'Ana Paula': [...bloquear([SEG], [A1]), ...bloquear([SEX], [A6])],
  'Robson': bloquear([TER, QUI], [A1]),
  'Aline': bloquear([SEG, QUA], [A1]),
  'Aparecida': bloquear([SEX], [A5, A6]),
  'Juliana S': [...bloquear([TER, QUA], [A1, A2, A3, A4]), ...bloquear([SEG, TER, QUA], [A5, A6])],
  'Rafael': [...bloquear([SEG, TER], [A5, A6]), ...bloquear([QUA], [A6])],
  'Marcos': [...bloquear([QUA, QUI, SEX], [A1, A2, A3, A4]), ...bloquear(DIAS, [A5, A6])],
  'Raimundo': [...bloquear([QUA, QUI, SEX], [A1, A2, A3, A4]), ...bloquear(DIAS, [A5, A6])],
};

/** A partir de novembro, as escolas já estão montando a grade do ano seguinte. */
const anoLetivo = () => {
  const hoje = new Date();
  return String(hoje.getFullYear() + (hoje.getMonth() >= 10 ? 1 : 0));
};

/** Cria a escola de exemplo (de `dono`, quando informado) e devolve o id. */
export async function criarEscolaExemplo(prisma: PrismaClient, dono?: string) {
  const school = await prisma.school.create({
    data: { name: NOME_ESCOLA_EXEMPLO, horarios: JSON.stringify(HORARIOS), dono, dre: 'DRE Penha', ano: anoLetivo() },
  });

  const disciplinas = new Map<string, string>();
  for (const d of DISCIPLINAS) {
    const subject = await prisma.subject.create({ data: { ...d, schoolId: school.id } });
    disciplinas.set(d.sigla, subject.id);
  }

  const atribuicoes = Object.entries(TURMAS).flatMap(([turma, lista]) =>
    [...lista, ...COMUNS].map(([prof, sigla, aulas]) => ({ turma, prof, sigla, aulas })));

  const professores = new Map<string, string>();
  for (const nome of new Set(atribuicoes.map(a => a.prof))) {
    const teacher = await prisma.teacher.create({
      data: { name: nome, schoolId: school.id, restrictions: JSON.stringify(RESTRICOES[nome] ?? []) },
    });
    professores.set(nome, teacher.id);
  }

  const turmas = new Map<string, string>();
  for (const nome of Object.keys(TURMAS)) {
    const cls = await prisma.class.create({ data: { name: nome, schoolId: school.id } });
    turmas.set(nome, cls.id);
  }

  for (const a of atribuicoes) {
    const teacherId = professores.get(a.prof)!;
    const subjectId = disciplinas.get(a.sigla)!;
    await prisma.teacherClassSubject.create({ data: { teacherId, subjectId, classId: turmas.get(a.turma)!, aulas: a.aulas } });
    await prisma.teacher.update({ where: { id: teacherId }, data: { subjects: { connect: { id: subjectId } } } });
  }
  return { school, professores: professores.size, disciplinas: disciplinas.size, turmas: turmas.size, atribuicoes: atribuicoes.length };
}
