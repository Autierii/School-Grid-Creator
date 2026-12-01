import { Request, Router } from 'express';
import { School } from '@prisma/client';
import { prisma } from '../db';
import { criarEscolaExemplo } from '../exemplo';
import { HttpError, horariosDaEscola, listaHorarios, texto } from '../http';

export const schoolsRouter = Router();

const contagens = { _count: { select: { teachers: true, classes: true, subjects: true, schedules: true } } };

/**
 * Chave secreta de quem está usando (gerada no navegador, cabeçalho `X-Dono`).
 * A lista de escolas mostra só as do dono; quem tem o link de uma escola (id) consegue abri-la.
 */
function donoDe(req: Request) {
  const dono = String(req.headers['x-dono'] ?? '').trim();
  return dono.length >= 16 && dono.length <= 100 ? dono : '';
}

/** Escola no formato da API: horários como lista e sem a chave do dono. */
function paraApi<T extends School>({ dono, ...school }: T, req: Request) {
  return { ...school, horarios: horariosDaEscola(school.horarios), minha: Boolean(dono) && dono === donoDe(req) };
}

/** Texto opcional dos impressos: string vazia apaga. */
const opcional = (valor: unknown) => (typeof valor === 'string' ? valor.trim() || null : undefined);

schoolsRouter.post('/schools', async (req, res) => {
  const dono = donoDe(req);
  if (!dono) throw new HttpError(400, 'Navegador sem identificação. Recarregue a página e tente de novo.');
  const school = await prisma.school.create({ data: { name: texto(req.body.name, 'nome'), dono }, include: contagens });
  res.json(paraApi(school, req));
});

schoolsRouter.post('/schools/exemplo', async (req, res) => {
  const dono = donoDe(req);
  if (!dono) throw new HttpError(400, 'Navegador sem identificação. Recarregue a página e tente de novo.');
  const { school } = await criarEscolaExemplo(prisma, dono);
  res.json({ id: school.id });
});

schoolsRouter.get('/schools', async (req, res) => {
  const dono = donoDe(req);
  if (!dono) {
    res.json([]);
    return;
  }
  const schools = await prisma.school.findMany({ where: { dono }, orderBy: { createdAt: 'asc' }, include: contagens });
  res.json(schools.map(s => paraApi(s, req)));
});

schoolsRouter.get('/schools/:id', async (req, res) => {
  const school = await prisma.school.findUnique({ where: { id: req.params.id }, include: contagens });
  if (!school) throw new HttpError(404, 'Escola não encontrada.');

  // Total de aulas semanais cadastradas (soma das atribuições), útil para o painel.
  const { _sum } = await prisma.teacherClassSubject.aggregate({
    where: { class: { schoolId: school.id } },
    _sum: { aulas: true },
  });
  res.json({ ...paraApi(school, req), totalAulas: _sum.aulas ?? 0 });
});

schoolsRouter.put('/schools/:id', async (req, res) => {
  const data: { name?: string; horarios?: string; orgao?: string | null; dre?: string | null; ano?: string | null } = {
    orgao: opcional(req.body.orgao),
    dre: opcional(req.body.dre),
    ano: opcional(req.body.ano),
  };
  if (req.body.name !== undefined) data.name = texto(req.body.name, 'nome');
  if (req.body.horarios !== undefined) {
    const horarios = listaHorarios(req.body.horarios);
    if (!horarios) throw new HttpError(400, 'Horários inválidos.');
    data.horarios = JSON.stringify(horarios);
  }
  const school = await prisma.school.update({ where: { id: req.params.id }, data });
  res.json(paraApi(school, req));
});

schoolsRouter.delete('/schools/:id', async (req, res) => {
  const school = await prisma.school.findUnique({ where: { id: req.params.id } });
  if (!school) throw new HttpError(404, 'Escola não encontrada.');
  if (!school.dono || school.dono !== donoDe(req)) throw new HttpError(403, 'Só quem criou a escola pode excluí-la.');
  await prisma.school.delete({ where: { id: school.id } });
  res.json({ success: true });
});
