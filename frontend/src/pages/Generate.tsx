import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Gauge, Layers, Play, Save, SlidersHorizontal, Users } from 'lucide-react';
import HorariosEditor from '../components/HorariosEditor';
import { GradeModal, GradeView } from '../components/GradeView';
import { Alert, Button, Card, IconBadge, Input, PageHeader } from '../components/ui';
import { api, ApiError, DIAS, mensagemDeErro } from '../lib/api';
import { useDialogs } from '../lib/dialogs';
import { useBloqueios, useSchool } from '../lib/hooks';
import type { Grade, Lesson, ResultadoGrade } from '../lib/types';

export default function Generate() {
  const { school, reloadSchool } = useSchool();
  const { toast } = useDialogs();

  // `null` = ainda não editado: usa os horários salvos na escola.
  const [editados, setEditados] = useState<string[] | null>(null);
  const horarios = editados ?? school?.horarios ?? [];
  const alterado = editados !== null && editados.join('|') !== school?.horarios.join('|');

  const [resultado, setResultado] = useState<ResultadoGrade | null>(null);
  const [loading, setLoading] = useState(false);
  const [salvandoHorarios, setSalvandoHorarios] = useState(false);
  const [error, setError] = useState('');
  const [problemas, setProblemas] = useState<string[]>([]);
  const [nomeGrade, setNomeGrade] = useState('');
  const [salva, setSalva] = useState(false);
  const [idSalva, setIdSalva] = useState<string | null>(null);
  // `null` = ainda não mexeu: usa a opção salva na escola.
  const [duplasEditado, setDuplasEditado] = useState<boolean | null>(null);
  const preferirDuplas = duplasEditado ?? school?.preferirDuplas ?? false;
  // Grade exibida: começa igual à gerada e muda com os ajustes manuais.
  const [grade, setGrade] = useState<Grade | null>(null);
  const bloqueios = useBloqueios(school?.id);

  // Aulas atribuídas por turma, para conferir antes de gerar.
  const [porTurma, setPorTurma] = useState<[string, number][]>([]);
  const schoolId = school?.id;
  const totalAulas = school?.totalAulas;
  useEffect(() => {
    if (!schoolId) return;
    api<(Lesson & { class: { name: string } })[]>(`/schools/${schoolId}/lessons`)
      .then(lessons => {
        const soma = new Map<string, number>();
        lessons.forEach(l => soma.set(l.class.name, (soma.get(l.class.name) ?? 0) + l.aulas));
        setPorTurma([...soma].sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true })));
      })
      .catch(() => setPorTurma([]));
  }, [schoolId, totalAulas]);

  if (!school) return null;

  const slots = DIAS.length * horarios.length;

  const handleSaveHorarios = async () => {
    setSalvandoHorarios(true);
    try {
      await api(`/schools/${school.id}`, { method: 'PUT', json: { horarios } });
      setEditados(null);
      reloadSchool();
      toast('Horários salvos.');
    } catch (e) {
      toast(mensagemDeErro(e), 'error');
    }
    setSalvandoHorarios(false);
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    setProblemas([]);
    setResultado(null);
    setSalva(false);
    setIdSalva(null);
    try {
      const data = await api<ResultadoGrade>(`/schools/${school.id}/generate`, { method: 'POST', json: { horarios, preferirDuplas } });
      setResultado(data);
      setGrade(data.grade);
      setNomeGrade(`Grade de ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`);
      setEditados(null);
      reloadSchool(); // o backend salva os horários usados
    } catch (err) {
      setError(mensagemDeErro(err));
      if (err instanceof ApiError && Array.isArray(err.data?.problemas)) setProblemas(err.data.problemas);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!resultado || !grade) return;
    try {
      const json = { name: nomeGrade.trim() || 'Grade sem nome', data: JSON.stringify(grade) };
      // Depois de salva, novos ajustes atualizam a mesma grade do histórico.
      if (idSalva) {
        await api(`/schedules/${idSalva}`, { method: 'PUT', json });
      } else {
        const nova = await api<{ id: string }>(`/schools/${school.id}/schedules`, { method: 'POST', json });
        setIdSalva(nova.id);
      }
      setSalva(true);
      reloadSchool();
      toast(idSalva ? 'Ajustes salvos.' : 'Grade salva no histórico.');
    } catch (err) {
      toast(mensagemDeErro(err), 'error');
    }
  };

  return (
    <>
      <PageHeader eyebrow="Gerador" title="Gerar nova grade" description="Defina os horários de aula e deixe o sistema distribuir as aulas sem choques de professor." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-5 flex items-center gap-3">
            <IconBadge icon={Clock} size="sm" />
            <div>
              <h2 className="font-semibold text-slate-900">Horários das aulas</h2>
              <p className="text-sm text-slate-500">Os mesmos para os 5 dias da semana, na ordem em que acontecem.</p>
            </div>
          </div>

          <HorariosEditor value={horarios} onChange={setEditados} />

          {alterado && (
            <Alert tone="warning" className="mt-4">
              As restrições dos professores usam os <strong>nomes</strong> dos horários. Se você renomeou algum, revise as restrições na tela de Professores.
            </Alert>
          )}

          <div className="mt-6 border-t border-slate-200/70 pt-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900"><SlidersHorizontal size={15} className="text-slate-400" /> Preferências</h3>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-slate-50">
              <input
                type="checkbox"
                checked={preferirDuplas}
                onChange={e => setDuplasEditado(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-brand-600"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900">Preferir aulas duplas?</span>
                <span className="block text-xs text-slate-500">
                  Tenta juntar as aulas da mesma disciplina em pares seguidos no mesmo dia (ex.: 2 aulas de Matemática em sequência). Leva alguns segundos a mais.
                </span>
              </span>
            </label>
            <p className="mt-2 text-xs text-slate-500">
              As preferências de horário de cada professor são marcadas na tela de Professores, na aba Horários.
            </p>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-200/70 pt-5 sm:flex-row sm:justify-end">
            {alterado && (
              <Button variant="secondary" icon={Save} loading={salvandoHorarios} onClick={handleSaveHorarios} disabled={!horarios.length}>
                Salvar horários
              </Button>
            )}
            <Button size="lg" icon={Play} loading={loading} onClick={handleGenerate} disabled={!horarios.length}>
              {loading ? 'Gerando...' : 'Gerar grade'}
            </Button>
          </div>

          {error && (
            <Alert tone="error" title={error} className="mt-5">
              {problemas.length > 0 && (
                <ul className="mt-1 list-disc space-y-1 pl-5">{problemas.map(p => <li key={p}>{p}</li>)}</ul>
              )}
            </Alert>
          )}
        </Card>

        <Card className="h-fit p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900"><Gauge size={17} className="text-slate-400" /> Resumo</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="flex items-center gap-2 text-slate-500"><Layers size={15} /> Turmas</dt><dd className="font-mono font-medium text-slate-900">{school._count.classes}</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-2 text-slate-500"><Users size={15} /> Professores</dt><dd className="font-mono font-medium text-slate-900">{school._count.teachers}</dd></div>
            <div className="flex justify-between"><dt className="flex items-center gap-2 text-slate-500"><Clock size={15} /> Aulas possíveis por turma</dt><dd className="font-mono font-medium text-slate-900">{slots}</dd></div>
            <div className="flex justify-between border-t border-slate-200/70 pt-3"><dt className="text-slate-500">Aulas atribuídas (total)</dt><dd className="font-mono font-medium text-slate-900">{school.totalAulas ?? 0}</dd></div>
          </dl>
          {porTurma.length > 0 && slots > 0 && (
            <div className="mt-5 border-t border-slate-200/70 pt-4">
              <h3 className="mb-2 text-xs font-medium tracking-wider text-slate-400 uppercase">Conferência por turma</h3>
              <ul className="space-y-1.5 text-sm">
                {porTurma.map(([turma, aulas]) => {
                  const falta = slots - aulas;
                  return (
                    <li key={turma} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-700">{turma}</span>
                      <span className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-xs ring-1 ring-inset ${
                        falta === 0 ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : falta > 0 ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-red-50 text-red-700 ring-red-200'
                      }`} title={falta === 0 ? 'Todos os horários preenchidos' : falta > 0 ? `${falta} horário(s) ficarão vagos` : `${-falta} aula(s) a mais do que cabe na semana`}>
                        {aulas}/{slots}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11px] text-slate-400">Verde: semana completa · amarelo: sobram horários vagos · vermelho: aulas demais.</p>
            </div>
          )}
          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500 ring-1 ring-inset ring-slate-200/60">
            O gerador garante: nenhum professor em duas turmas ao mesmo tempo, horários bloqueados respeitados e no máximo 2 aulas da mesma disciplina por dia em cada turma. Depois disso, tenta atender as preferências: horários preferidos dos professores e, se marcado, aulas duplas.
          </p>
        </Card>
      </div>

      {resultado && (
        <GradeModal
          titulo={resultado.completa ? 'Grade gerada com sucesso!' : 'Grade gerada com conflitos'}
          subtitulo={grade !== resultado.grade
            ? 'Ajustada manualmente · os choques, se houver, aparecem em vermelho'
            : resultado.completa
            ? [
                `Nenhum choque de horário · resolvida em ${resultado.tempoMs < 1000 ? `${resultado.tempoMs} ms` : `${(resultado.tempoMs / 1000).toFixed(1)} s`}`,
                resultado.duplas && `${resultado.duplas.formadas} de ${resultado.duplas.possiveis} aulas duplas`,
              ].filter(Boolean).join(' · ')
            : 'Não foi possível eliminar todos os choques. Veja os detalhes abaixo.'}
          icone={<IconBadge icon={resultado.completa ? CheckCircle2 : AlertTriangle} tone={resultado.completa ? 'emerald' : 'amber'} />}
          acoes={
            <>
              <Input
                value={nomeGrade}
                onChange={e => setNomeGrade(e.target.value)}
                disabled={salva}
                className="min-w-0 flex-1 sm:w-64 sm:flex-none"
                placeholder="Nome da grade"
                aria-label="Nome da grade"
              />
              <Button variant={salva ? 'secondary' : 'success'} icon={salva ? CheckCircle2 : Save} onClick={handleSave} disabled={salva}>
                {salva ? 'Salva no histórico' : idSalva ? 'Salvar ajustes' : 'Salvar grade'}
              </Button>
            </>
          }
          onClose={() => { setResultado(null); setGrade(null); }}
        >
          {((resultado.conflitos.length > 0 && grade === resultado.grade) || resultado.avisos.length > 0) && (
            <div className="no-print mx-auto mb-6 max-w-[1400px] space-y-3">
              {resultado.conflitos.length > 0 && grade === resultado.grade && (
                <Alert tone="error" title={`Conflitos (${resultado.conflitos.length})`}>
                  <ul className="list-disc space-y-0.5 pl-5">{resultado.conflitos.map(c => <li key={c}>{c}</li>)}</ul>
                </Alert>
              )}
              {resultado.avisos.length > 0 && (
                <Alert tone="warning" title={`Avisos (${resultado.avisos.length})`}>
                  <ul className="list-disc space-y-0.5 pl-5">{resultado.avisos.map(a => <li key={a}>{a}</li>)}</ul>
                </Alert>
              )}
            </div>
          )}
          {grade && (
            <GradeView
              grade={grade}
              horarios={resultado.horarios}
              nome={nomeGrade || 'grade'}
              school={school}
              bloqueios={bloqueios}
              onChange={g => { setGrade(g); setSalva(false); }}
            />
          )}
        </GradeModal>
      )}
    </>
  );
}
